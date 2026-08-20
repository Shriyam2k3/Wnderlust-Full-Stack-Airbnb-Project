const Listing = require("../models/listing");
const { GoogleGenAI } = require("@google/genai");

// Fallback intelligent parser if API key is absent or fails
function fallbackExtractPreferences(prompt) {
    const text = prompt.toLowerCase();
    const prefs = {
        destination: "",
        budget: null,
        guests: null,
        duration: 1,
        category: "",
        tripType: "",
        preferences: [],
        amenities: [],
    };

    // Budget extraction (e.g. 5000, 5,000, 5k)
    const budgetMatch = text.match(/(?:under|below|budget|less than|\u20B9|rs\.?|inr)\s*(\d+[\d,]*)/i) ||
                        text.match(/(\d+[\d,]*)\s*(?:rs|inr|\u20B9|budget)/i);
    if (budgetMatch) {
        prefs.budget = parseInt(budgetMatch[1].replace(/,/g, ""));
    }

    // Duration extraction (e.g. 3 days, 2 nights)
    const durationMatch = text.match(/(\d+)\s*(?:day|night)/i);
    if (durationMatch) {
        prefs.duration = parseInt(durationMatch[1]);
    }

    // Guests extraction (e.g. 2 people, 4 guests)
    const guestMatch = text.match(/(\d+)\s*(?:people|guest|person|adult)/i);
    if (guestMatch) {
        prefs.guests = parseInt(guestMatch[1]);
    }

    // Category extraction
    if (text.includes("mountain") || text.includes("hill") || text.includes("cabin")) prefs.category = "Mountains";
    else if (text.includes("beach") || text.includes("ocean") || text.includes("sea")) prefs.category = "Trending";
    else if (text.includes("pool") || text.includes("swim")) prefs.category = "Amazing Pools";
    else if (text.includes("castle") || text.includes("fort")) prefs.category = "Castles";
    else if (text.includes("camp") || text.includes("tent")) prefs.category = "Camping";
    else if (text.includes("farm") || text.includes("nature")) prefs.category = "Farms";
    else if (text.includes("city") || text.includes("urban")) prefs.category = "Iconic Cities";
    else if (text.includes("boat") || text.includes("lake")) prefs.category = "Boats";

    // Known locations in sample data
    const locations = ["malibu", "new york", "aspen", "goa", "paris", "tokyo", "london", "manali", "bali", "rome", "dubai", "shimla", "jaipur", "kerala", "florence", "tuscany"];
    for (const loc of locations) {
        if (text.includes(loc)) {
            prefs.destination = loc;
            break;
        }
    }

    // Extract preference keywords
    const keywords = ["peaceful", "romantic", "luxury", "family", "cozy", "scenic", "quiet", "cheap", "affordable", "modern", "historic"];
    keywords.forEach(kw => {
        if (text.includes(kw)) prefs.preferences.push(kw);
    });

    // Extract amenity preferences
    const amenitiesList = ["wifi", "pool", "kitchen", "parking", "air conditioning", "ac", "pet friendly", "balcony", "view"];
    amenitiesList.forEach(am => {
        if (text.includes(am)) prefs.amenities.push(am);
    });

    return prefs;
}

module.exports.getRecommendations = async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
            return res.status(400).json({ success: false, message: "Please provide a travel prompt." });
        }

        let preferences = null;
        const apiKey = process.env.GEMINI_API_KEY;

        if (apiKey && apiKey !== "your_gemini_api_key_here" && apiKey !== "") {
            try {
                const ai = new GoogleGenAI({ apiKey });
                const model = "gemini-3.6-flash";
                const systemPrompt = `Extract travel preferences from the user's trip request into valid JSON only. Do not include markdown codeblocks or extra text. Format:
{
  "destination": "string",
  "budget": number or null,
  "guests": number or null,
  "duration": number or null (default 1),
  "category": "string (one of: Trending, Rooms, Iconic Cities, Mountains, Castles, Amazing Pools, Camping, Farms, Arctic, Domes, Boats)",
  "tripType": "string",
  "preferences": ["array of keywords"],
  "amenities": ["array of requested features"]
}`;
                const response = await ai.models.generateContent({
                    model,
                    contents: [
                        { role: "user", parts: [{ text: `${systemPrompt}\nUser Trip Request: "${prompt}"` }] }
                    ]
                });

                const rawText = response.text ? response.text.trim() : "";
                const cleanJson = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
                preferences = JSON.parse(cleanJson);
            } catch (err) {
                console.warn("Gemini AI extraction fallback trigger:", err.message);
                preferences = fallbackExtractPreferences(prompt);
            }
        } else {
            preferences = fallbackExtractPreferences(prompt);
        }

        if (!preferences) {
            preferences = fallbackExtractPreferences(prompt);
        }

        // Fetch candidate listings from database safely
        const allListings = await Listing.find().populate("reviews").populate("owner");

        if (!allListings || allListings.length === 0) {
            return res.json({
                success: true,
                recommendations: [],
                message: "No listings currently in database."
            });
        }

        const duration = preferences.duration && preferences.duration > 0 ? preferences.duration : 1;
        const requestedGuests = preferences.guests || 1;

        // Score candidates
        const scoredListings = allListings.map((listing) => {
            let score = 0;
            const reasons = [];

            // 1. Destination Match (+30)
            if (preferences.destination && preferences.destination.length > 0) {
                const dest = preferences.destination.toLowerCase();
                const loc = (listing.location || "").toLowerCase();
                const country = (listing.country || "").toLowerCase();
                const title = (listing.title || "").toLowerCase();

                if (loc.includes(dest) || country.includes(dest) || title.includes(dest)) {
                    score += 30;
                    reasons.push(`✓ Matches your location (${listing.location})`);
                }
            } else {
                score += 15; // neutral baseline
            }

            // 2. Category Match (+20)
            if (preferences.category && listing.category) {
                if (listing.category.toLowerCase() === preferences.category.toLowerCase()) {
                    score += 20;
                    reasons.push(`✓ Matches category (${listing.category})`);
                }
            } else {
                score += 10;
            }

            // 3. Budget Match (+20)
            const totalPrice = (listing.price || 0) * duration;
            if (preferences.budget && preferences.budget > 0) {
                if (totalPrice <= preferences.budget) {
                    score += 20;
                    reasons.push(`✓ Fits within your budget (₹${totalPrice.toLocaleString("en-IN")} for ${duration} night${duration > 1 ? "s" : ""})`);
                } else if (totalPrice <= preferences.budget * 1.25) {
                    score += 10;
                    reasons.push(`✓ Slightly above budget but great value`);
                }
            } else {
                score += 15;
            }

            // 4. Trip Type / Keywords Match (+20)
            const searchText = `${listing.title} ${listing.description} ${listing.category}`.toLowerCase();
            let kwMatches = 0;
            if (preferences.preferences && preferences.preferences.length > 0) {
                preferences.preferences.forEach((kw) => {
                    if (searchText.includes(kw.toLowerCase())) kwMatches++;
                });
            }
            if (kwMatches > 0) {
                score += Math.min(20, kwMatches * 10);
                reasons.push(`✓ Fits trip preferences`);
            } else {
                score += 10;
            }

            // 5. Rating (+10)
            let avgRating = 0;
            if (listing.reviews && listing.reviews.length > 0) {
                const totalRating = listing.reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
                avgRating = totalRating / listing.reviews.length;
            }
            if (avgRating >= 4) {
                score += 10;
                reasons.push(`✓ Highly rated stay (${avgRating.toFixed(1)} ★)`);
            } else if (avgRating > 0) {
                score += 5;
            } else {
                score += 5; // Default for new listings
            }

            // Guest capacity check
            if (listing.maxGuests && requestedGuests > listing.maxGuests) {
                score = Math.max(10, score - 20); // penalty
            }

            const matchPercentage = Math.min(99, Math.max(40, score));

            return {
                listing,
                matchScore: matchPercentage,
                reasons: reasons.length > 0 ? reasons : ["✓ Recommended stay for your trip"],
                totalPriceForStay: totalPrice,
                gstForStay: Math.round(totalPrice * 0.18),
                grandTotalForStay: totalPrice + Math.round(totalPrice * 0.18),
            };
        });

        // Sort descending by score
        scoredListings.sort((a, b) => b.matchScore - a.matchScore);

        const exactMatches = scoredListings.filter((item) => item.matchScore >= 70);
        const recommendations = (exactMatches.length >= 2 ? exactMatches : scoredListings).slice(0, 5);

        const isExactMatch = exactMatches.length > 0;

        return res.json({
            success: true,
            isExactMatch,
            extractedPreferences: preferences,
            recommendations,
            fallbackTips: !isExactMatch ? [
                "Increasing your budget threshold",
                "Choosing a broader region or city",
                "Exploring properties in neighbouring categories"
            ] : []
        });

    } catch (err) {
        console.error("AI Recommendation error:", err);
        return res.status(500).json({ success: false, message: "Failed to generate AI recommendations." });
    }
};
