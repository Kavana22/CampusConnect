-- Create YOUR user (password = "password")
CREATE USER 'campususer'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON campusconnect_db.* TO 'campususer'@'localhost';
GRANT ALL PRIVILEGES ON *.* TO 'campususer'@'localhost';
FLUSH PRIVILEGES;
