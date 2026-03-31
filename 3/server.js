const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// ✅ FIX 1: Removed deprecated options (useNewUrlParser & useUnifiedTopology
//    are no longer needed in Mongoose 7+, they cause warnings)
mongoose.connect("mongodb://127.0.0.1:27017/placementDB")
    .then(() => console.log("✅ MongoDB Connected"))
    .catch(err => console.error("❌ MongoDB Error:", err.message));

// ✅ Schema + Model
const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },   // FIX 2: trim whitespace
    department: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    package: { type: Number, required: true, min: 0 }        // FIX 3: prevent negative package
}, { timestamps: true }); // FIX 4: adds createdAt & updatedAt automatically

const Student = mongoose.model("Student", studentSchema);

// ✅ HOME ROUTE
app.get("/", async (req, res) => {
    try {
        const count = await Student.countDocuments();
        res.send(`
            <html><head><title>Student Placement</title></head>
            <body style="font-family:Arial;text-align:center;">
                <h1>🚀 Student Placement Dashboard</h1>
                <h2>Total Students: ${count}</h2>
                <a href="/students">View All Students</a>
            </body></html>
        `);
    } catch (error) {
        res.status(500).send("Error fetching count");
    }
});

// ✅ CREATE
app.post("/students", async (req, res) => {
    try {
        // FIX 5: Validate required fields before hitting DB
        const { name, department, company, package: pkg } = req.body;
        if (!name || !department || !company || pkg === undefined) {
            return res.status(400).json({ error: "❌ All fields required: name, department, company, package" });
        }

        const student = new Student(req.body);
        const saved = await student.save();
        res.status(201).json({ message: "✅ Student added", data: saved });

    } catch (err) {
        // FIX 6: Return 400 for validation errors, 500 for server errors
        const status = err.name === "ValidationError" ? 400 : 500;
        res.status(status).json({ error: err.message });
    }
});

// ✅ READ ALL
app.get("/students", async (req, res) => {
    try {
        const data = await Student.find();
        res.json({ count: data.length, students: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ✅ READ ONE
app.get("/students/:id", async (req, res) => {
    try {
        // FIX 7: Handle invalid MongoDB ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: "❌ Invalid student ID" });
        }

        const data = await Student.findById(req.params.id);

        // FIX 8: Handle student not found (was returning null silently)
        if (!data) return res.status(404).json({ error: "❌ Student not found" });

        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ✅ UPDATE
app.put("/students/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: "❌ Invalid student ID" });
        }

        const updated = await Student.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true } // FIX 9: runValidators applies schema rules on update
        );

        if (!updated) return res.status(404).json({ error: "❌ Student not found" });

        res.json({ message: "✅ Student updated", data: updated });
    } catch (err) {
        const status = err.name === "ValidationError" ? 400 : 500;
        res.status(status).json({ error: err.message });
    }
});

// ✅ DELETE
app.delete("/students/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: "❌ Invalid student ID" });
        }

        const deleted = await Student.findByIdAndDelete(req.params.id);

        // FIX 10: Handle delete on non-existent student
        if (!deleted) return res.status(404).json({ error: "❌ Student not found" });

        res.json({ message: "✅ Student deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ✅ FIX 11: 404 fallback for unknown routes
app.use((req, res) => {
    res.status(404).json({ error: "❌ Route not found" });
});

// ✅ Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});