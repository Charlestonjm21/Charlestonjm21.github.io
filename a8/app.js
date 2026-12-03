/* ============================================================
   COMP 322 - Assignment 8
   app.js
   Author: Charlestone Mayenga
   Purpose: Express REST API backed by MongoDB Atlas. Routes
            for /api/student are added step by step.
   ============================================================ */

const express = require("express");
const path = require("path");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = 3000;

// The connection string comes from .env, never from this file
const client = new MongoClient(process.env.MONGO_URI);

// Filled in once the database connection is open
let students;

// Parse JSON bodies sent by the AJAX calls
app.use(express.json());

// Serve student.html from the public folder only. Serving the
// project root would expose .env and app.js.
app.use(express.static(path.join(__dirname, "public")));

/* ------------------------------------------------------------
   POST /api/student: add a new student
   The student ID must be 6 digits and unique.
   ------------------------------------------------------------ */
app.post("/api/student", async function (req, res) {
    try {
        const { firstName, lastName, studentId, address, phone, email } = req.body;

        if (!firstName || !lastName || !studentId) {
            return res.status(400).send("Error: first name, last name and student ID are required");
        }
        if (!/^\d{6}$/.test(studentId)) {
            return res.status(400).send("Error: student ID must be exactly 6 digits");
        }

        // Reject duplicates before inserting
        const existing = await students.findOne({ studentId: studentId });
        if (existing) {
            return res.status(409).send("Error: student ID " + studentId + " already exists");
        }

        await students.insertOne({ firstName, lastName, studentId, address, phone, email });
        res.send("Success: student " + studentId + " added");
    } catch (err) {
        console.error(err);
        res.status(500).send("Error: server problem");
    }
});

/* ------------------------------------------------------------
   Connect to MongoDB first, then start accepting requests
   ------------------------------------------------------------ */
async function start() {
    await client.connect();
    students = client.db("COMP322-Mayenga").collection("student");

    // A unique index makes the database itself refuse duplicate IDs
    await students.createIndex({ studentId: 1 }, { unique: true });

    app.listen(PORT, function () {
        console.log("Server running at http://localhost:" + PORT);
    });
}

start().catch(function (err) {
    console.error("Could not start:", err.message);
    process.exit(1);
});