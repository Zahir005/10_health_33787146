// database/db.js


require('dotenv').config();

const mysql = require('mysql');

// Read config from environment, with sensible defaults for the VM
const DB_HOST = process.env.HEALTH_HOST || 'localhost';
const DB_USER = process.env.HEALTH_USER || 'health_app';
const DB_PASSWORD = process.env.HEALTH_PASSWORD || 'qwertyuiop';
const DB_NAME = process.env.HEALTH_DATABASE || 'health';


const connection = mysql.createPool({
    connectionLimit: 10,
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
});

// A simple utility function to test the connection
function ping() {
    connection.getConnection((err, conn) => {
        if (err) {
            console.error('Database Connection Error:', err.code);
            return;
        }
        console.log('Successfully connected to MySQL database:', DB_NAME);
        conn.release();
    });
}

// Export a promise-based query function for cleaner async/await use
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
