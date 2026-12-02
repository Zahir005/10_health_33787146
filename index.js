const request = require("request");
const express = require("express");
const path = require("path");
const mysql = require("mysql2");
const session = require("express-session");
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
const port = 8000;

// EJS view engine
app.set("view engine", "ejs");
app.set("views", [__dirname, path.join(__dirname, "views")]);



// Parse form POST bodies
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  res.locals.username = req.session?.username || null;
  next();
});

app.use(express.static(__dirname, {
  etag: false,
  lastModified: false,
  maxAge: 0
}));

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});


// Sessions for login
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-only-change-me", 
    resave: false,
    saveUninitialized: false,
  })
);

// Small helper for template data
const shopData = { shopName: "Zahirs Fitness App" };
app.locals.shopData = shopData;



const db = mysql.createPool({
  connectionLimit: 10,
  host: process.env.HEALTH_HOST || "localhost",
  user: process.env.HEALTH_USER || "root",
  password: process.env.HEALTH_PASSWORD || "",
  database: process.env.HEALTH_DATABASE || "health",
});

db.getConnection((err, conn) => {
  if (err) {
    console.error("❌ Error connecting to MySQL:", err.code);
  } else {
    console.log("✅ Connected to MySQL");
    conn.release();
  }
});


// Require login for protected routes
function redirectLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

// Log login attempts
function logAudit(username, success, ip) {
  const sql =
    "INSERT INTO login_audits (username, login_time, success, ip_address) VALUES (?, NOW(), ?, ?)";
  db.query(sql, [username, success, ip || null], (err) => {
    if (err) console.error("Error inserting into login_audits:", err);
  });
}



app.get("/", (req, res) => {
  res.render("index", {
    pageTitle: "Welcome to Zahirs Fitness App",
  });
});

app.get("/about", (req, res) => {
  res.render("about", {
    pageTitle: "About Zahirs Fitness App",
    appDescription:
      "Zahirs Fitness App lets you register, log workouts, view reports, and look up nutrition data using an external API.",
  });
});




app.get("/register", (req, res) => {
  res.render("register", {
    pageTitle: "Register",
    error: null,
    success: null,
  });
});

app.post("/register", async (req, res) => {
  const { username, first_name, last_name, email, password, confirm_password } =
    req.body;

    if (!username || !first_name || !last_name || !email || !password) {
      return res.render("register", {
        pageTitle: "Register",
        error: "All fields are required.",
        success: null,
        form: { username, first_name, last_name, email },
      });
    }
    
    if (password !== confirm_password) {
      return res.render("register", {
        pageTitle: "Register",
        error: "Passwords do not match.",
        success: null,
        form: { username, first_name, last_name, email },
      });
    }
    

  // Check if username or email already exists
  const checkSql = "SELECT id FROM users WHERE username = ? OR email = ?";
  db.query(checkSql, [username, email], async (err, rows) => {
    if (err) {
      console.error("DB error on registration check:", err);
      return res.render("register", {
        pageTitle: "Register",
        error: "Database error when checking existing users.",
        success: null,
      });
    }

    if (rows.length > 0) {
      return res.render("register", {
        pageTitle: "Register",
        error: "Username or email already exists.",
        success: null,
      });
    }

    try {
      const hash = await bcrypt.hash(password, 10);
      const insertSql =
        "INSERT INTO users (username, first_name, last_name, email, password_hash) VALUES (?, ?, ?, ?, ?)";
      db.query(
        insertSql,
        [username, first_name, last_name, email, hash],
        (err2) => {
          if (err) {
            console.error("DB error on registration check:", err);
            return res.render("register", {
              pageTitle: "Register",
              error: "Database error when checking existing users.",
              success: null,
              form: { username, first_name, last_name, email },
            });
          }
          

          res.render("register", {
            pageTitle: "Register",
            error: null,
            success: "Account created successfully. You can now log in.",
          });
        }
      );
    } catch (hashErr) {
      console.error("Hash error:", hashErr);
      res.render("register", {
        pageTitle: "Register",
        error: "Error hashing password.",
        success: null,
      });
    }
  });
});



app.get("/login", (req, res) => {
  res.render("login", {
    pageTitle: "Admin Login",
    error: null,
  });
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const ip = req.ip || req.connection.remoteAddress;

  if (!username || !password) {
    return res.render("login", {
      pageTitle: "Admin Login",
      error: "Username and password are required.",
    });
  }

  const sql = "SELECT * FROM users WHERE username = ?";
  db.query(sql, [username], async (err, rows) => {
    if (err) {
      console.error("DB error on login:", err);
      return res.render("login", {
        pageTitle: "Admin Login",
        error: "Database error when checking user.",
      });
    }

    if (rows.length === 0) {
      logAudit(username, false, ip);
      return res.render("login", {
        pageTitle: "Admin Login",
        error: "Invalid username or password.",
      });
    }

    const user = rows[0];

    try {
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        logAudit(username, false, ip);
        return res.render("login", {
          pageTitle: "Admin Login",
          error: "Invalid username or password.",
        });
      }

      // Success
      req.session.userId = user.id;
      req.session.username = user.username;
      logAudit(username, true, ip);

      res.render("login_success", {
        pageTitle: "Login Successful",
        username: user.username,
      });
    } catch (cmpErr) {
      console.error("bcrypt compare error:", cmpErr);
      res.render("login", {
        pageTitle: "Admin Login",
        error: "Error verifying password.",
      });
    }
  });
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});


app.get("/users/login", (req, res) => res.redirect("/login"));
app.get("/users/register", (req, res) => res.redirect("/register"));



// Log new workout form
app.get("/workouts/log", redirectLogin, (req, res) => {
  res.render("log_workout", {
    pageTitle: "Log Workout",
    errors: null,
    form: {},
  });
});

// Handle new workout POST
app.post("/workouts/log", redirectLogin, (req, res) => {
  const { activity_type, duration_mins, calories_burned, log_date } = req.body;
  const userId = req.session.userId;

  const errors = [];
  if (!activity_type) errors.push({ msg: "Activity type is required." });
  if (!duration_mins || isNaN(duration_mins) || duration_mins < 1)
    errors.push({ msg: "Duration must be at least 1 minute." });
  if (!log_date) errors.push({ msg: "Date is required." });

  if (errors.length > 0) {
    return res.status(400).render("log_workout", {
      pageTitle: "Log Workout",
      errors,
      form: req.body,
    });
  }

  const sql =
    "INSERT INTO workouts (user_id, activity_type, duration_mins, calories_burned, log_date) VALUES (?, ?, ?, ?, ?)";
  db.query(
    sql,
    [userId, activity_type.trim(), duration_mins, calories_burned || null, log_date],
    (err) => {
      if (err) {
        console.error("Error inserting workout:", err);
        return res.status(500).send("Error saving workout.");
      }
      res.redirect("/workouts/list");
    }
  );
});

// List workouts
app.get("/workouts/list", redirectLogin, (req, res) => {
  const userId = req.session.userId;
  const sql =
    "SELECT id, activity_type, duration_mins, calories_burned, log_date FROM workouts WHERE user_id = ? ORDER BY log_date DESC";

  db.query(sql, [userId], (err, rows) => {
    if (err) {
      console.error("Error fetching workouts:", err);
      return res.status(500).send("Error fetching workouts.");
    }

    res.render("workout_list", {
      shopData,
      loggedWorkouts: rows,
    });
  });
});

// Edit workout form
app.get("/workouts/edit/:id", redirectLogin, (req, res) => {
  const id = req.params.id;
  const userId = req.session.userId;

  const sql =
    "SELECT * FROM workouts WHERE id = ? AND user_id = ?";
  db.query(sql, [id, userId], (err, rows) => {
    if (err) {
      console.error("Error fetching workout for edit:", err);
      return res.status(500).send("Error fetching workout.");
    }
    if (rows.length === 0) return res.status(404).send("Workout not found.");

    res.render("edit_workout", {
      pageTitle: "Edit Workout",
      workout: rows[0],
      errors: null,
    });
  });
});

// Handle edit POST
app.post("/workouts/edit/:id", redirectLogin, (req, res) => {
  const id = req.params.id;
  const userId = req.session.userId;
  const { activity_type, duration_mins, calories_burned, log_date } = req.body;

  const sql =
    "UPDATE workouts SET activity_type = ?, duration_mins = ?, calories_burned = ?, log_date = ? WHERE id = ? AND user_id = ?";

  db.query(
    sql,
    [activity_type.trim(), duration_mins, calories_burned || null, log_date, id, userId],
    (err) => {
      if (err) {
        console.error("Error updating workout:", err);
        return res.status(500).send("Error updating workout.");
      }
      res.redirect("/workouts/list");
    }
  );
});

// Delete workout
app.post("/workouts/delete/:id", redirectLogin, (req, res) => {
  const id = req.params.id;
  const userId = req.session.userId;

  const sql = "DELETE FROM workouts WHERE id = ? AND user_id = ?";
  db.query(sql, [id, userId], (err) => {
    if (err) {
      console.error("Error deleting workout:", err);
      return res.status(500).send("Error deleting workout.");
    }
    res.redirect("/workouts/list");
  });
});



app.get("/search", redirectLogin, (req, res) => {
  const searchTerm = req.query.term ? req.query.term.trim() : "";
  const userId = req.session.userId;

  if (!searchTerm) {
    return res.render("search", {
      pageTitle: "Search Workouts",
      searchTerm: "",
      results: [],
    });
  }

  const sql = `
    SELECT activity_type AS activity,
           duration_mins AS duration,
           COALESCE(calories_burned, 0) AS calories_burned,
           DATE_FORMAT(log_date, '%Y-%m-%d') AS workout_date
    FROM workouts
    WHERE user_id = ? AND activity_type LIKE ?
  `;

  db.query(sql, [userId, "%" + searchTerm + "%"], (err, rows) => {
    if (err) {
      console.error("Error searching workouts:", err);
      return res.status(500).send("Error searching workouts.");
    }

    res.render("search", {
      pageTitle: "Search Workouts",
      searchTerm,
      results: rows,
    });
  });
});



app.get("/workouts/reports", redirectLogin, (req, res) => {
  const userId = req.session.userId;

  const totalSql = `
    SELECT COALESCE(SUM(calories_burned), 0) AS total
    FROM workouts
    WHERE user_id = ?
      AND log_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
  `;

  const topSql = `
    SELECT activity_type, COUNT(*) AS activity_count
    FROM workouts
    WHERE user_id = ?
    GROUP BY activity_type
    ORDER BY activity_count DESC
    LIMIT 3
  `;

  db.query(totalSql, [userId], (errTotal, totalRows) => {
    if (errTotal) {
      console.error("Error getting total calories:", errTotal);
      return res.status(500).send("Error fetching report.");
    }

    db.query(topSql, [userId], (errTop, topRows) => {
      if (errTop) {
        console.error("Error getting top activities:", errTop);
        return res.status(500).send("Error fetching report.");
      }

      const totalCalories =
        totalRows.length > 0 ? totalRows[0].total : 0;

      res.render("reports", {
        pageTitle: "Fitness Summary Report",
        totalCalories,
        topActivities: topRows,
      });
    });
  });
});



app.get("/api/workouts", redirectLogin, (req, res) => {
  const userId = req.session.userId;
  const sql =
    "SELECT id, activity_type, duration_mins, calories_burned, log_date FROM workouts WHERE user_id = ? ORDER BY log_date DESC";

  db.query(sql, [userId], (err, rows) => {
    if (err) {
      console.error("API workouts error:", err);
      return res.status(500).json({ error: "Database error." });
    }
    res.json(rows);
  });
});



// Uses Edamam Nutrition API via `request` (works on Node 14/16/18)
const NUTRITION_APP_ID = process.env.NUTRITION_APP_ID;
const NUTRITION_APP_KEY = process.env.NUTRITION_APP_KEY;

app.get("/nutrition", (req, res) => {
  const food = (req.query.food || "").trim();
  const defaultFood = "Protein";

  // First load – just show the form with a default suggestion
  if (!food) {
    return res.render("nutrition", {
      pageTitle: "Nutrition Facts Finder",
      foodQuery: defaultFood,
      nutritionData: null,
      errorMsg: null,
    });
  }

  // Check credentials
  if (!NUTRITION_APP_ID || !NUTRITION_APP_KEY) {
    return res.render("nutrition", {
      pageTitle: "Nutrition Facts Finder",
      foodQuery: food,
      nutritionData: null,
      errorMsg:
        "Nutrition API credentials are not configured (NUTRITION_APP_ID / NUTRITION_APP_KEY).",
    });
  }

  const url =
    "https://api.edamam.com/api/nutrition-data" +
    `?app_id=${encodeURIComponent(NUTRITION_APP_ID)}` +
    `&app_key=${encodeURIComponent(NUTRITION_APP_KEY)}` +
    `&nutrition-type=logging` +
    `&ingr=${encodeURIComponent(food)}`;

  request({ url, json: true }, (err, response, data) => {
    if (err) {
      console.error("Nutrition API exception:", err);
      return res.render("nutrition", {
        pageTitle: "Nutrition Facts Finder",
        foodQuery: food,
        nutritionData: null,
        errorMsg: "Error calling Nutrition API.",
      });
    }

    if (
      response.statusCode >= 400 ||
      !data ||
      data.status === "error" ||
      data.error
    ) {
      console.error("Nutrition API error:", data);
      return res.render("nutrition", {
        pageTitle: "Nutrition Facts Finder",
        foodQuery: food,
        nutritionData: null,
        errorMsg:
          (data && (data.message || data.error)) ||
          "Nutrition API returned an error.",
      });
    }

    const n = data.totalNutrients || {};
    const nutritionData = {
      label: food,
      nutrients: {
        ENERC_KCAL: n.ENERC_KCAL ? n.ENERC_KCAL.quantity.toFixed(1) : 0,
        PROCNT: n.PROCNT ? n.PROCNT.quantity.toFixed(1) : 0,
        FAT: n.FAT ? n.FAT.quantity.toFixed(1) : 0,
        CHOCDF: n.CHOCDF ? n.CHOCDF.quantity.toFixed(1) : 0,
        FIBTG: n.FIBTG ? n.FIBTG.quantity.toFixed(1) : 0,
      },
    };

    return res.render("nutrition", {
      pageTitle: "Nutrition Facts Finder",
      foodQuery: food,
      nutritionData,
      errorMsg: null,
    });
  });
});




app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).send("Internal server error.");
});

app.listen(port, () => {
  console.log(`✅ Server listening on http://localhost:${port}`);
});
