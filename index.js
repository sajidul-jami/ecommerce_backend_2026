const express = require('express');
const app = express();
const port = 3005;
const mysql = require('mysql');
const cors = require('cors'); // Import the CORS middleware
const jwt = require('jsonwebtoken');

app.use(cors()); // Use CORS middleware
app.use(express.json()); // Use this middleware to parse JSON requests


const pool = mysql.createPool({
    connectionLimit: 10, // adjust as needed
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'ecommerce_database',
    port: '3306'
});

//admin_login

app.post('/admin-login', (req, res) => {
    const { phone_number, password } = req.body;

    pool.query(
        'SELECT * FROM users WHERE phone_number = ?',
        [phone_number],
        async (error, results) => {

            if (error) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (results.length === 0) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const user = results[0];

            // check admin role
            if (user.role !== 'admin') {
                return res.status(403).json({ error: 'Access denied: Not admin' });
            }

            // simple password check (upgrade later to bcrypt)
            const match = password === user.password;

            if (!match) {
                return res.status(401).json({ error: 'Wrong password' });
            }

            // create token
            const token = jwt.sign(
                {
                    id: user.id,
                    role: user.role
                },
                "SECRET_KEY",
                { expiresIn: "7d" }
            );

            res.json({
                message: "Admin login success",
                token,
                user
            });
        }
    );
});

// Signup route
app.post('/signup', (req, res) => {
    const { phone_number, password } = req.body;


    // Check if phone_number and password are provided
    if (!phone_number || !password) {
        return res.status(400).json({ error: 'Phone number and password are required' });
    }

    // Check if the user already exists
    pool.query(
        'SELECT * FROM users WHERE phone_number = ?',
        [phone_number],
        (error, results) => {
            console.log("hello");
            if (error) {
                console.log('Error querying the database:', error);
                res.status(500).json({ error: 'Internal server error' });
            } else if (results.length > 0) {
                // If the user already exists
                res.status(409).json({ error: 'Phone number already in use' });
                console.log('Phone number already in use');
            } else {
                // Insert the new user into the database
                console.log('trying to incert into database')
                pool.query(
                    'INSERT INTO users (phone_number, password) VALUES (?, ?)',
                    [phone_number, password],
                    (insertError, insertResults) => {
                        if (insertError) {
                            console.error('Error inserting into the database:', insertError);
                            res.status(500).json({ error: 'Internal server error' });
                        } else {
                            console.log('Signup successful');
                            res.status(201).json({ message: 'Signup successful', userId: insertResults.insertId });
                        }
                    }
                );
            }
        }
    );
});

// Login route
app.post('/login', (req, res) => {
    const { phone_number, password } = req.body;


    // Check if phone_number and password are provided
    if (!phone_number || !password) {
        return res.status(400).json({ error: 'Phone number and password are required' });
    }

    // Query the database for the user
    pool.query(
        'SELECT * FROM users WHERE phone_number = ? AND password = ?',
        [phone_number, password],
        (error, results) => {
            if (error) {
                console.error('Error querying the database:', error);
                res.status(500).json({ error: 'Internal server error' });
            } else if (results.length === 0) {
                // If no matching user is found
                res.status(401).json({ error: 'Invalid phone number or password' });
            } else {
                // If a matching user is found, return the user data
                res.json({
                    message: 'Login successful',
                    user: results[0], // Sending the user details (excluding sensitive information like password)
                });
            }
        }
    );
});
//

// Sales route to insert user_id, products (with id and quantity), and sales_date
// Sales route to insert user_id, products (array of objects with id and quantity), and sales_date
app.post('/sales', (req, res) => {
    console.log("Sales called from backend");
    const { user_id, products, sales_date, location } = req.body;

    console.log("user_id:", user_id);
    console.log("products:", products);
    console.log("Date and Time:", sales_date);
    console.log("Location:", location);


    // Check if user_id, products, and sales_date are provided
    if (!user_id || !products || !sales_date || !location) {
        return res.status(400).json({ error: 'User ID, Products, and Sales Date are required' });
    }

    // Ensure products is an array and contains at least one product
    if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({ error: 'Products array must contain at least one product' });
    }

    // Insert the sale record into the sales table, including the array of products
    pool.query(
        'INSERT INTO sales (user_id, products, sales_date, location) VALUES (?, ?, ?, ?)',
        [user_id, JSON.stringify(products), sales_date, location], // Insert the entire products array as a JSON string
        (error, results) => {
            if (error) {
                console.error('Error inserting sale record into the database:', error);
                return res.status(500).json({ error: 'Internal server error' });
            } else {
                console.log('Sale record inserted successfully');
                res.status(201).json({
                    message: 'Sale record inserted successfully',
                    saleId: results.insertId, // Return the ID of the inserted sale
                });
            }
        }
    );
});

// Update user data route
app.post('/update-user', (req, res) => {
    const { id, name, phone_number, location } = req.body;

    // Check if the necessary fields are provided
    if (!id || !phone_number) {
        return res.status(400).json({ error: 'All fields (id, name, phone number, location) are required' });
    }

    // Update the user data in the database
    pool.query(
        'UPDATE users SET user_name = ?, phone_number = ?, location = ? WHERE id = ?',
        [name, phone_number, location, id],
        (error, results) => {
            if (error) {
                console.error('Error updating user data:', error);
                return res.status(500).json({ error: 'Internal server error' });
            }

            if (results.affectedRows === 0) {
                // No user was updated, likely because the ID does not exist
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({ message: 'User data updated successfully' });
        }
    );
});



// Example route to fetch data from a MySQL table
app.get('/sajid', (req, res) => {
    res.json('sajid');
});
app.get('/products', (req, res) => {
    pool.query('SELECT * FROM  products', (error, results, fields) => {
        if (error) {
            res.status(500).send('Error fetching users from database');
        } else {
            res.json(results);
            //console.log(results);
        }
    });
});

app.get('/singleproducts/:id', (req, res) => {
    const { id } = req.params;
    pool.query('SELECT * FROM products WHERE id = ?', [id], (error, results) => {
        if (error) {
            res.status(500).send('Error fetching product from database');
        } else if (results.length === 0) {
            res.status(404).send('Product not found');
        } else {
            res.json(results[0]); // Send the single product as JSON
            //console.log(results[0]);
        }
    });
});

// Close MySQL connection pool when the application exits
process.on('SIGINT', () => {
    pool.end((err) => {
        if (err) {
            console.error(err);
            process.exit(1);
        } else {
            console.log('MySQL connection pool closed');
            process.exit(0);
        }
    });
});
app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})