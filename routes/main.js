// routes/main.js  

const express = require("express")
const router = express.Router()
const { check, validationResult } = require('express-validator');
const request = require("request"); 

const redirectLogin = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/users/login');
    } else {
        next();
    }
};

// Handle our routes
router.get('/',function(req, res, next){
    res.render('index.ejs')
});

router.get('/about',function(req, res, next){
    res.render('about.ejs') 
});

router.get("/nutrition", function (req, res, next) {
    

    let foodQuery = req.query.food || "Protein Shake";
    const simulatedResponse = {
        label: foodQuery,
        nutrients: {
            ENERC_KCAL: 250,
            PROCNT: 25.0,
            FAT: 4.0,
            CHOCDF: 15.0,
            FIBTG: 1.0
        }
    };

    if (foodQuery.toLowerCase() === 'error') {
        return res.render("nutrition.ejs", {
            foodQuery: foodQuery,
            nutritionData: null,
            errorMsg: "External API temporarily unavailable."
        });
    }

    
    setTimeout(() => {
        res.render("nutrition.ejs", {
            foodQuery: foodQuery,
            nutritionData: simulatedResponse,
            errorMsg: null
        });
    }, 500);
});

// Logout route 
router.get('/logout', redirectLogin, (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('./')
        }
        res.send('You are now logged out. <a href="./">Home</a>')
    })
})

// Export the router
module.exports = router;