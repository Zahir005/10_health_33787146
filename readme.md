# Zahirs Fitness App

A Dynamic Web Application built for the Dynamic Web Applications module.  
The app allows users to register, log in, track workouts, view fitness reports, search activity data, and retrieve nutrition information using an external API.



# Features

- Home page with navigation to all major sections
- User registration and login (bcrypt password hashing)
- Session-based authentication
- Workout logging (Create, Read, Update, Delete)
- Search workouts by activity type
- Fitness summary report (last 30 days)
- External Nutrition Facts Finder (Edamam API)
- Login auditing for security monitoring
- Consistent dark-themed UI using shared EJS layout

---

## Technology Stack

- Node.js
- Express.js
- EJS (server-side templating)
- MySQL
- bcrypt
- express-session
- dotenv
- Edamam Nutrition Analysis API

---

# Project Structure


.
├── index.js
├── api.js
├── workout.js
├── database.js
├── package.json
├── package-lock.json
├── style.css
├── views/
│   ├── layout.ejs
│   ├── footer.ejs
│   ├── index.ejs
│   ├── about.ejs
│   ├── register.ejs
│   ├── login.ejs
│   ├── login_success.ejs
│   ├── log_workout.ejs
│   ├── edit_workout.ejs
│   ├── workout_list.ejs
│   ├── search.ejs
│   ├── reports.ejs
│   └── nutrition.ejs
├── create_db.sql
├── insert_test_data.sql
├── report.docx / report.pdf
└── links.txt

 Page                 | Route               
| ------------------- | ------------------- |
| Home                | `/`                 |
| About               | `/about`            |
| Register            | `/register`         |
| Login               | `/login`            |
| Log Workout         | `/workouts/log`     |
| View Workouts       | `/workouts/list`    |
| Search Workouts     | `/search`           |
| Fitness Reports     | `/workouts/reports` |
| Nutrition Finder    | `/nutrition`        |
| Workouts API        | `/api/workouts`     |

2. Install dependencies
npm install

3. Set up the database
Launch MySQL
sudo mysql
Run the following scripts:
SOURCE create_db.sql;
SOURCE insert_test_data.sql;
This will:
Create the health database
Create required tables
Insert test data including the default marking user

4. Start the server
node index.js

5. Open in browser
http://localhost:8000
dotenv
To avoid hard-coding sensitive configuration such as database credentials and API keys, this project uses the dotenv module.

1. Create a .env file in the project root
HEALTH_HOST=localhost
HEALTH_USER=health_app
HEALTH_PASSWORD=your_db_password
HEALTH_DATABASE=health
HEALTH_BASE_PATH=http://localhost:8000

NUTRITION_APP_ID=your_edamam_app_id
NUTRITION_APP_KEY=your_edamam_app_key

2. Load environment variables
At the top of index.js:
require('dotenv').config();
The application then accesses these values via process.env.

3. Ignore .env in Git
The .env file is excluded via .gitignore so sensitive credentials are not pushed to version control.
Audit
To track both successful and failed login attempts, an audit logging feature is implemented.
1. Audit table
Login attempts are stored in a login_audits table containing:
username
timestamp
success flag
IP address

2. Logging login attempts
Each time a user attempts to log in:
A successful login is recorded with success = true
A failed login is recorded with success = false
This provides a simple audit trail for security monitoring.
Validation
Server-side validation is applied to ensure data integrity and prevent invalid submissions.
Registration
Username, email, first name, last name required
Password confirmation must match
Duplicate usernames and emails are prevented
Login
Username and password must be provided
Workouts
Activity type required
Duration must be a positive number
Date must be provided
Static pages such as the home and about pages do not require validation.
API Documentation
This application exposes a JSON API endpoint for workout data.
GET /api/workouts
Returns all workouts belonging to the logged-in user in JSON format.
http://localhost:8000/api/workouts
Response:
JSON array of workout objects including activity type, duration, calories, and date
If the user is not authenticated, access to the endpoint is denied.
Security Notes
Passwords are hashed using bcrypt
Sessions are used to protect authenticated routes
SQL queries are parameterised
Sensitive configuration stored in environment variables
Login attempts are audited
Default User (for marking)

CSS does work, however will need to control/command + shift + R to load the css or else the page is normal without css.
A default test user is created by insert_test_data.sql.
