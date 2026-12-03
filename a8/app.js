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
   GET /api/student?name=...: find students by first or last name
   Used by the Find button when a name is typed instead of an ID.
   Declared separately from the :id route below, so they never clash.
   ------------------------------------------------------------ */
app.get("/api/student", async function (req, res) {
    try {
        const name = (req.query.name || "").trim();
        if (name === "") {
            return res.status(400).send("Error: enter a name to search for");
        }

        // Escape characters that have special meaning in a regex so
        // the search text is treated as plain text
        const safe = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const pattern = new RegExp(safe, "i");   // i = ignore case

        const found = await students
            .find({ $or: [{ firstName: pattern }, { lastName: pattern }] },
                  { projection: { _id: 0 } })
            .toArray();

        if (found.length === 0) {
            return res.status(404).send("Error: no student found named " + name);
        }
        res.json(found);
    } catch (err) {
        console.error(err);
        res.status(500).send("Error: server problem");
    }
});

/* ------------------------------------------------------------
   GET /api/student/:id: find one student by student ID
   ------------------------------------------------------------ */
app.get("/api/student/:id", async function (req, res) {
    try {
        const student = await students.findOne(
            { studentId: req.params.id },
            { projection: { _id: 0 } }
        );
        if (!student) {
            return res.status(404).send("Error: no student with ID " + req.params.id);
        }
        res.json(student);
    } catch (err) {
        console.error(err);
        res.status(500).send("Error: server problem");
    }
});

/* ------------------------------------------------------------
   PUT /api/student/:id: update a student by student ID
   Only fields that were filled in are changed. The ID itself
   is never changed.
   ------------------------------------------------------------ */
app.put("/api/student/:id", async function (req, res) {
    try {
        const { firstName, lastName, address, phone, email } = req.body;

        // Build the update from non-empty fields only
        const changes = {};
        if (firstName) changes.firstName = firstName;
        if (lastName)  changes.lastName = lastName;
        if (address)   changes.address = address;
        if (phone)     changes.phone = phone;
        if (email)     changes.email = email;

        if (Object.keys(changes).length === 0) {
            return res.status(400).send("Error: fill in at least one field to update");
        }

        const result = await students.updateOne(
            { studentId: req.params.id },
            { $set: changes }
        );

        // matchedCount is 0 when no document has that ID
        if (result.matchedCount === 0) {
            return res.status(404).send("Error: no student with ID " + req.params.id);
        }
        res.send("Success: student " + req.params.id + " updated");
    } catch (err) {
        console.error(err);
        res.status(500).send("Error: server problem");
    }
});

/* ------------------------------------------------------------
   DELETE /api/student/:id: delete a student by student ID
   ------------------------------------------------------------ */
app.delete("/api/student/:id", async function (req, res) {
    try {
        const result = await students.deleteOne({ studentId: req.params.id });

        if (result.deletedCount === 0) {
            return res.status(404).send("Error: no student with ID " + req.params.id);
        }
        res.send("Success: student " + req.params.id + " deleted");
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
        console.log("Student page: http://localhost:" + PORT + "/student.html");
    });
}

start().catch(function (err) {
    console.error("Could not start:", err.message);
    process.exit(1);
});