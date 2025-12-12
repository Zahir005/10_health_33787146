// database/db.js
const mysql = require('mysql');

const connection = mysql.createPool({
    connectionLimit: 10,
    host: process.env.HEALTH_HOST,
    user: process.env.HEALTH_USER,
    password: process.env.HEALTH_PASSWORD,
    database: process.env.HEALTH_DATABASE, 
});

// A simple utility function to test the connection
function ping() {
    connection.getConnection((err, conn) => {
        if (err) {
            console.error('Database Connection Error:', err.code);
            return;
        }
        console.log('Successfully connected to MySQL database: ' + process.env.HEALTH_DATABASE);
        conn.release();
    });
}

// Export a promise based query function for cleaner async/await use (Advanced Technique)
function query(sql, values) {
    return new Promise((resolve, reject) => {
        connection.query(sql, values, (error, results) => {
            if (error) {
                return reject(error);
            }
            resolve(results);
        });
    });
}

module.exports = {
    query,
    ping
};