const express = require("express");

const app = express();
const PORT = 3000;

// ✅ Middleware - parses incoming JSON requests
app.use(express.json());

// In-memory "database"
let students = [];
let idCounter = 1;

// ✅ FIX 1: Async delay is fine for simulation, but idCounter
//    must be incremented BEFORE push to avoid race conditions
function saveStudent(student) {
    return new Promise((resolve) => {
        setTimeout(() => {
            student.id = idCounter++;
            students.push(student);
            resolve(student);
        }, 500);
    });
}

function getStudents() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(students);
        }, 500);
    });
}

// ✅ Default route
app.get("/", (req, res) => {
    res.send("🚀 Student API is running!");
});

// ✅ FIX 2: Trim name & company to avoid " " (whitespace) passing validation
app.post("/add-student", async (req, res) => {
    try {
        const name    = req.body.name?.trim();
        const company = req.body.company?.trim();

        if (!name || !company) {
            return res.status(400).json({
                message: "❌ Name and company are required"
            });
        }

        // ✅ FIX 3: Create a NEW object instead of mutating req.body directly
        const newStudent = { name, company };
        const savedStudent = await saveStudent(newStudent);

        res.status(201).json({
            message: "✅ Student added successfully",
            data: savedStudent
        });

    } catch (error) {
        // ✅ FIX 4: Log the actual error for easier debugging
        console.error("Add student error:", error);
        res.status(500).json({ message: "❌ Error adding student" });
    }
});

// ✅ Route to get all students
app.get("/students", async (req, res) => {
    try {
        const data = await getStudents();
        res.json({ count: data.length, students: data });
    } catch (error) {
        console.error("Fetch students error:", error);
        res.status(500).json({ message: "❌ Error fetching students" });
    }
});

// ✅ FIX 5: Handle unknown routes (404 fallback)
app.use((req, res) => {
    res.status(404).json({ message: "❌ Route not found" });
});

// ✅ Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
