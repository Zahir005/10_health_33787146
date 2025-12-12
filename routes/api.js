

const express = require("express");
const router = express.Router();

// Middleware to get user ID and require login
const getUserId = (req, res, next) => {
    const username = req.session.userId;

    if (!username) {
        return res.status(401).json({ error: "Authentication required for API access." });
    }

    const sqlquery = "SELECT id FROM users WHERE username = ?";
    db.query(sqlquery, [username], (err, result) => {
        if (err || result.length === 0) {
            return res.status(401).json({ error: "Authentication Error: User not found." });
        }
        req.userId = result[0].id;
        next();
    });
};

router.get("/workouts", getUserId, function (req, res, next) {
    // Advanced API endpoint with filters/sorting for workouts
    const activity_type = req.query.activity;       
    const min_duration = req.query.min_duration;    
    const max_calories = req.query.max_calories;    
    const sort = req.query.sort;                    

    // Base query only selects data for the authenticated user
    let sqlquery = "SELECT id, activity_type, duration_mins, calories_burned, log_date FROM workouts WHERE user_id = ?";
    let params = [req.userId]; 
    let conditions = [];
    
    // Activity Type filter (partial match)
    if (activity_type && activity_type.trim() !== "") {
        conditions.push("activity_type LIKE ?");
        params.push("%" + req.sanitize(activity_type) + "%");
    }

    // Duration filter
    if (min_duration && !isNaN(parseInt(min_duration))) {
        conditions.push("duration_mins >= ?");
        params.push(parseInt(min_duration));
    }

    // Max Calories filter
    if (max_calories && !isNaN(parseInt(max_calories))) {
        conditions.push("calories_burned <= ?");
        params.push(parseInt(max_calories));
    }

    // Append conditional filters
    if (conditions.length > 0) {
        sqlquery += " AND " + conditions.join(" AND ");
    }

    // Sort option
    if (sort === "date") {
        sqlquery += " ORDER BY log_date DESC"; 
    } else if (sort === "duration") {
        sqlquery += " ORDER BY duration_mins DESC";
    } else {
        sqlquery += " ORDER BY log_date DESC"; 
    }

    db.query(sqlquery, params, (err, result) => {
        if (err) {
            console.error("API DB Error:", err);
            return res.status(500).json({ error: "Database query failed." });
        }
        res.json(result); 
    });
});

module.exports = router;