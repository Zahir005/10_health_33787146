

const express = require("express")
const router = express.Router()
const { check, validationResult } = require('express-validator');

// Middleware to protect routes 
const redirectLogin = (req, res, next) => {
    if (!req.session.userId) {
      res.redirect('/users/login') 
    } else { 
        next();
    } 
}

const getUserId = (req, res, next) => {
    const username = req.session.userId;
    if (!username) return res.status(401).send("Authentication Error: User not logged in.");

    const sqlquery = "SELECT id FROM users WHERE username = ?";
    db.query(sqlquery, [username], (err, result) => {
        if (err || result.length === 0) {
            console.error("User not found or DB error:", err);
            return res.status(401).send("Authentication Error: User not found in DB.");
        }
        req.userId = result[0].id; // Stores the user ID for query access
        next();
    });
};

router.use(getUserId); 


router.get('/list', redirectLogin, function(req, res, next) {
    
    let sqlquery = "SELECT id, activity_type, duration_mins, calories_burned, log_date FROM workouts WHERE user_id = ? ORDER BY log_date DESC"; 
    
    db.query(sqlquery, [req.userId], (err, result) => {
        if (err) {
            next(err)
        }
        res.render("list_workouts.ejs", { loggedWorkouts: result });
     });
});


router.get('/log', redirectLogin, function(req, res, next) {
    res.render("log_workout.ejs", { errors: null, form: {} }); 
});

router.post('/logged', 
    redirectLogin,
    [
        // Validation 
        check('activity_type').notEmpty().withMessage('Activity type is required.'),
        check('duration_mins').isInt({ min: 1 }).withMessage('Duration must be a positive integer in minutes.'),
        check('calories_burned').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Calories must be a positive integer, or leave blank.'),
        check('log_date').isDate().withMessage('A valid date is required.'),
    ],
    function (req, res, next) {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.render('log_workout.ejs', { errors: errors.array(), form: req.body });
        }
        
        // Sanitize and prepare data
        const activity_type = req.sanitize(req.body.activity_type);
        const duration_mins = req.sanitize(req.body.duration_mins);
        const calories_burned = req.sanitize(req.body.calories_burned) || null;
        const log_date = req.sanitize(req.body.log_date);
        const user_id = req.userId;

        let sqlquery = "INSERT INTO workouts (user_id, activity_type, duration_mins, calories_burned, log_date) VALUES (?, ?, ?, ?, ?)"
        let newrecord = [user_id, activity_type, duration_mins, calories_burned, log_date]
        
        db.query(sqlquery, newrecord, (err, result) => {
            if (err) {
                next(err)
            }
            else {
                res.send(`Workout logged successfully! Type: ${activity_type}. <a href="/workouts/list">View Workouts</a>`)
            }
        })
});



router.get('/search', redirectLogin, function(req, res, next){
    res.render("search_workouts.ejs", { errors: null }); 
});

router.get('/search-result',
    redirectLogin,
    [
        check('keyword').notEmpty().withMessage("Please enter a search term")
    ],
    function (req, res, next) {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.render('search_workouts.ejs', { errors: errors.array() });
        }
        else {
            let keyword = req.sanitize(req.query.keyword);
            let sqlquery = "SELECT * FROM workouts WHERE user_id = ? AND activity_type LIKE ?";
            let searchValue = '%' + keyword + '%';

            db.query(sqlquery, [req.userId, searchValue], (err, result) => {
                if (err) {
                    next(err);
                } else {
                    res.render("search_result_workouts.ejs", { searchTerm: keyword, foundWorkouts: result });
                }
            });
        }
});



router.get('/reports', redirectLogin, function(req, res, next) {
    
 
    const sqlTotalCalories = `
        SELECT SUM(calories_burned) AS total_calories
        FROM workouts 
        WHERE user_id = ? AND log_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`; 

    const sqlTopActivities = `
        SELECT activity_type, COUNT(id) AS activity_count
        FROM workouts 
        WHERE user_id = ?
        GROUP BY activity_type
        ORDER BY activity_count DESC
        LIMIT 3`;

    db.query(sqlTotalCalories, [req.userId], (err1, caloriesResult) => {
        if (err1) return next(err1);

        db.query(sqlTopActivities, [req.userId], (err2, activitiesResult) => {
            if (err2) return next(err2);

            res.render("reports.ejs", {
                totalCalories: caloriesResult[0].total_calories || 0,
                topActivities: activitiesResult
            });
        });
    });
});


// GET route
router.get('/edit/:id', redirectLogin, function(req, res, next) {
    const workoutId = req.sanitize(req.params.id);
    const sqlquery = "SELECT id, activity_type, duration_mins, calories_burned, log_date FROM workouts WHERE id = ? AND user_id = ?";

    db.query(sqlquery, [workoutId, req.userId], (err, result) => {
        if (err) return next(err);
        if (result.length === 0) {
            return res.status(404).send("Workout not found or access denied.");
        }
        res.render("edit_workout.ejs", { workout: result[0], errors: null });
    });
});


router.post('/edit/:id', redirectLogin, [
        check('activity_type').notEmpty().withMessage('Activity type is required.'),
        check('duration_mins').isInt({ min: 1 }).withMessage('Duration must be a positive integer in minutes.'),
        check('calories_burned').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Calories must be a positive integer, or leave blank.'),
        check('log_date').isDate().withMessage('A valid date is required.'),
    ],
    function (req, res, next) {
        const errors = validationResult(req);
        const workoutId = req.sanitize(req.params.id);
        
        if (!errors.isEmpty()) {
            return res.render('edit_workout.ejs', { 
                errors: errors.array(),
                workout: { ...req.body, id: workoutId }
            });
        }
        
        const activity_type = req.sanitize(req.body.activity_type);
        const duration_mins = req.sanitize(req.body.duration_mins);
        const calories_burned = req.sanitize(req.body.calories_burned) || null;
        const log_date = req.sanitize(req.body.log_date);

        const sqlquery = `
            UPDATE workouts 
            SET activity_type = ?, duration_mins = ?, calories_burned = ?, log_date = ? 
            WHERE id = ? AND user_id = ?
        `;
        let record = [activity_type, duration_mins, calories_burned, log_date, workoutId, req.userId];
        
        db.query(sqlquery, record, (err, result) => {
            if (err) {
                next(err);
            }
            else {
                res.send(`Workout ID ${workoutId} updated successfully! <a href="/workouts/list">View Workouts</a>`);
            }
        });
    }
);

// POST route to handle DELETE
router.post('/delete/:id', redirectLogin, function(req, res, next) {
    const workoutId = req.sanitize(req.params.id);
    
    const sqlquery = "DELETE FROM workouts WHERE id = ? AND user_id = ?";
    
    db.query(sqlquery, [workoutId, req.userId], (err, result) => {
        if (err) {
            next(err);
        } else if (result.affectedRows === 0) {
            res.status(403).send("Delete failed: Workout not found or access denied.");
        } else {
            res.redirect('/workouts/list'); 
        }
    });
});

// Export the router
module.exports = router;