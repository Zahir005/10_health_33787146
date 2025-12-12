# Create database script for Zahirs Fitness App
CREATE DATABASE IF NOT EXISTS health;
USE health;

# 1. Users table (Compulsory: Registration, Login, Hashing)
CREATE TABLE IF NOT EXISTS users (
    id            INT NOT NULL AUTO_INCREMENT,
    username      VARCHAR(50) NOT NULL UNIQUE,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    PRIMARY KEY (id)
);

# 2. Workouts table (Compulsory: CRUD operations, replaces 'books')
CREATE TABLE IF NOT EXISTS workouts (
    id            INT AUTO_INCREMENT,
    user_id       INT,
    activity_type VARCHAR(100) NOT NULL,  -- e.g., 'Running', 'Weightlifting'
    duration_mins INT NOT NULL,           -- duration in minutes
    calories_burned INT,
    log_date      DATE NOT NULL,
    PRIMARY KEY(id),
    -- Ensure workouts are tied to a user (Crucial for multi-user app)
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

# 3. Login Audits table (Compulsory: Auditing)
CREATE TABLE IF NOT EXISTS login_audits (
    id INT NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    login_time DATETIME NOT NULL,
    success BOOLEAN NOT NULL,
    ip_address VARCHAR(45),
    PRIMARY KEY (id)
);