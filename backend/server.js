import fs from "fs";
//import https from "https";
import http from "http";
import express from "express";
import session from "express-session";
import cors from "cors";
import { Gateway, Wallets } from "fabric-network";
import path from "path";
import crypto from "crypto"; // Import crypto for hashing
import bcrypt from "bcrypt";
import multer from "multer"; // Using multer for file uploads
import validator from "validator";
import dotenv from "dotenv"; // This loads the environment variables from your .env file
import rateLimit from "express-rate-limit"; // For rate limiting
import helmet from "helmet"; // To secure HTTP headers
//import { v4 as uuidv4 } from "uuid";
// Initialize dotenv for environment variables
dotenv.config();
import { fileURLToPath } from "url";

// ES Modules workaround for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Import custom modules
import { classifyCrime } from "./crimedetector.js"; // Import the crime classification function
import { connectToFabric, mysqlConnection } from "./fabricConnector.js"; // Your connection function
import { uploadFiles } from "./run.js"; // Import the IPFS upload function

// Your app logic here
app.use(
  cors({
    origin: "http://localhost:5173", // Specify your frontend origins here
    credentials: true, // Allow cookies and session credentials
  })
);

// Session setup (with cookie configuration)
app.use(
  session({
    secret: "Nik@16310909!@", // Replace with a strong secret
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 60000 * 60, // 1 hour
    },
  })
);

// Middleware for parsing JSON body data
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(helmet()); // Secure HTTP headers
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Define uploadDir inside the function where 'file' is available
    const uploadDir = file.mimetype.startsWith("image/")
      ? "./uploads/images"
      : "./uploads/videos";

    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    cb(null, uploadDir); // Pass the uploadDir to cb()
  },
  filename: (req, file, cb) => {
    const fileName = Date.now() + path.extname(file.originalname);
    cb(null, fileName);
  },
});

const uploads = multer({ storage: storage });
const upload = multer({ storage: storage });

// Store uploaded files' paths for later deletion
let uploadedFiles = {};

app.post("/upload", upload.array("file[]"), (req, res) => {
  // Initialize an array to store the URLs of uploaded files
  let fileUrls = [];

  // Iterate through the uploaded files
  req.files.forEach((file) => {
    const fileUrl = `http://localhost:3000/uploads/${
      file.mimetype.startsWith("image/") ? "images" : "videos"
    }/${file.filename}`;

    // Store the file path for later deletion (optional)
    uploadedFiles[file.filename] = path.join(
      __dirname,
      "uploads",
      file.mimetype.startsWith("image/") ? "images" : "videos",
      file.filename
    );

    // Push the file URL to the fileUrls array
    fileUrls.push(fileUrl);
  });

  // Send the file URLs and file names back to the frontend
  res.send({ fileUrls, fileNames: req.files.map((file) => file.filename) });
});

app.delete("/delete-file/:fileName", (req, res) => {
  const fileName = req.params.fileName;

  // Find the file path from memory (stored in uploadedFiles)
  const filePath = uploadedFiles[fileName];

  if (!filePath) {
    return res.status(404).send("File not found.");
  }

  // Make sure the file path is absolute
  const absoluteFilePath = path.resolve(filePath); // Ensure the path is absolute

  // Remove the file from the server using fs.unlink
  fs.unlink(absoluteFilePath, (err) => {
    if (err) {
      console.error("Error deleting file:", err);
      return res.status(500).send("Error deleting file.");
    }

    // Optionally, remove the file path from the uploadedFiles object
    delete uploadedFiles[fileName];

    res.send("File deleted successfully.");
  });
});

// Route to check session for user identity
app.get("/get-identity-session", (req, res) => {
  console.log("Session data:", req.session);
  if (req.session.userIdentity) {
    return res.json({ success: true, userIdentity: req.session.userIdentity });
  }
  return res
    .status(400)
    .json({ success: false, message: "No user identity found in session" });
});

// POST /connect route to set userIdentity in the session
app.post("/connect", async (req, res) => {
  const { userIdentity } = req.body;

  try {
    if (!userIdentity) {
      return res.status(400).json({
        success: false,
        message: "User identity is required",
      });
    }

    // Attempt to connect to the Fabric network (replace with actual logic)
    const fabricConnection = await connectToFabric(userIdentity);

    if (fabricConnection.success) {
      // Store userIdentity in the session
      req.session.userIdentity = userIdentity;

      res.json({
        success: true,
        message: `Successfully connected as ${userIdentity} to Fabric network`,
      });
    } else {
      res.status(500).json({
        success: false,
        message: `Failed to connect to Fabric network: ${fabricConnection.message}`,
      });
    }
  } catch (error) {
    console.error("Error during Fabric connection:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while connecting to the Fabric network.",
    });
  }
});

// ✅ Function to generate the hash of the crime report data
function generateHash(crimeId, description, date, status) {
  const dataString = `${crimeId}${description}${date}${status}`;
  return crypto.createHash("sha256").update(dataString).digest("hex");
}

// ✅ Function to get the original hash from Hyperledger Fabric (Blockchain)
async function getBlockchainHash(crimeId) {
  const wallet = await Wallets.newFileSystemWallet(walletPath);
  const gateway = new Gateway();

  try {
    await gateway.connect(JSON.parse(fs.readFileSync(ccpPath, "utf8")), {
      wallet,
      identity: "appUser", // Ensure 'appUser' exists in the wallet
      discovery: { enabled: true, asLocalhost: true },
    });

    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    // Query blockchain for the crime report hash
    const result = await contract.evaluateTransaction("readCrime", crimeId);
    return result.toString(); // The original hash from the blockchain
  } catch (error) {
    console.error(`❌ Error retrieving hash from blockchain: ${error.message}`);
    return null;
  } finally {
    await gateway.disconnect();
  }
}
function generateCrimeId() {
  // Generate a random integer between 10000 and 99999 (5-digit number)
  const crimeId = Math.floor(Math.random() * 90000) + 10000;
  return crimeId;
}

app.post("/updateAssignmentStatus", async (req, res) => {
  const { crimeId, status, userIdentity } = req.body;

  console.log(
    `Updating status for Crime ID ${crimeId} to ${status} by user ${userIdentity}`
  );

  try {
    // Attempt to connect to the Fabric network
    try {
      // Connect to Fabric using user identity and orgMSP

      const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP"; // Set OrgMSP based on user identity
      const gatewayResponse = await connectToFabric(userIdentity, orgMSP); // Use the session's user identity

      if (!gatewayResponse.success) {
        return res.status(500).json({ error: "Failed to connect to Fabric" });
      }

      const gateway = gatewayResponse.gateway;
      // Check if gateway is valid and connected
      if (!gateway || !gateway.getNetwork) {
        return res
          .status(500)
          .json({ error: "Failed to get network from Fabric Gateway" });
      }

      // Convert crimeId and status to strings
      const newStatus = String(status);

      const network = await gateway.getNetwork("mychannel");
      const contract = network.getContract("app");

      // Submit the transaction to update the status in the ledger
      await contract.submitTransaction(
        "updateAssignmentStatus",
        String(crimeId),
        newStatus
      );
      console.log(`Crime report ${crimeId} status updated to: ${newStatus}`);

      // Disconnect from Fabric after the transaction is complete
      gateway.disconnect();

      // Respond with success message
      res.json({
        message: `✅ Crime report ${crimeId} updated to status: ${newStatus}`,
      });
    } catch (fabricError) {
      console.error("❌ Fabric submit error:", fabricError.message);
      return res.status(500).json({
        error: `Failed to update Fabric data: ${fabricError.message}`,
      });
    }
  } catch (err) {
    console.error("Error updating assignment:", err);
    return res.status(500).send({ error: "Server error" });
  }
});

// POST route to report a crime and upload files to IPFS
app.post("/report", uploads.array("file[]"), async (req, res) => {
  const { description, anonyname, userIdentity } = req.body;
  const status = req.body.status || "unverified";
  const date = new Date().toISOString().slice(0, 19).replace("T", " "); // 'YYYY-MM-DD HH:MM:SS'

  // Validate required fields
  if (!description || !date || !status || !anonyname || !userIdentity) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // Generate unique crimeId using UUID
    const crimeId = generateCrimeId();

    // Other logic remains the same...
    const dataHash = generateHash(description, date, status);

    // Map userIdentity to rb_id (You can expand this if needed)
    const identityToRbId = {
      Buenavista: 1,
      Mahay: 2,
    };

    const rb_id = identityToRbId[userIdentity] || null; // Default to null if not found

    const crimeCategory = classifyCrime({ description });

    // Handle multiple file uploads and get their links
    let mediaLinks = await uploadFiles(req.files.map((file) => file.path));

    // Create the clickable IPFS links and store them in `mediaLinks` array
    const clickableLinks = mediaLinks.map((link) => {
      return `https://gateway.pinata.cloud/ipfs/${link}`;
    });
    const mediaLink =
      clickableLinks.length > 0 ? clickableLinks.join(",") : null;

    if (!userIdentity) {
      return res
        .status(400)
        .json({ error: "User identity is not found in the session" });
    }
    console.log(
      `Reporting crime with ID: ${crimeId}, Category: ${crimeCategory}, Media Link: ${mediaLink}, description: ${description}
      ${anonyname}, ${date}, ${status}, ${dataHash}, ${rb_id}`
    ); // Log the generated crimeId
    // Connect to Fabric and submit the crime report
    try {
      const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP";
      const gatewayResponse = await connectToFabric(userIdentity, orgMSP);
      if (!gatewayResponse.success) {
        return res.status(500).json({ error: "Failed to connect to Fabric" });
      }

      const gateway = gatewayResponse.gateway;
      const network = await gateway.getNetwork("mychannel");
      const contract = network.getContract("app");

      // Send the full report data to Fabric with the new crimeId
      await contract.submitTransaction(
        "reportCrime",
        String(crimeId), // Use dynamically generated crimeId
        String(description),
        String(date),
        String(status),
        String(dataHash),
        String(anonyname),
        String(rb_id),
        String(crimeCategory),
        String(mediaLink)
      );
      res.json({ message: "✅ Crime reported successfully" });
      gateway.disconnect();
    } catch (fabricError) {
      console.error("❌ Fabric submit error:", fabricError.message);
      res.status(500).json({ error: "Failed to submit to Fabric" });
    }
  } catch (error) {
    console.error("❌ Outer error:", error.message);
    res.status(500).json({ error: error.message });
  }
});

/*app.get("/reports", async (req, res) => {
  console.log("🔍 /reports endpoint hit");

  // Extract userIdentity from the query params or session
  const userIdentity = req.query.userIdentity || req.session.userIdentity;

  if (!userIdentity) {
    return res.status(400).json({ error: "userIdentity is required" });
  }

  // Fetch pagination keys (startKey, endKey)
  const startKey = req.query.startKey || "0"; // Default to '0' if not provided
  const endKey = req.query.endKey || "999"; // Default to '999' if not provided

  try {
    const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP";
    const gatewayResponse = await connectToFabric(userIdentity, orgMSP);
    if (!gatewayResponse.success) {
      return res.status(500).json({ error: "Failed to connect to Fabric" });
    }

    const gateway = gatewayResponse.gateway;
    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    // Call the Fabric method to fetch crime reports with startKey and endKey for pagination
    const result = await contract.evaluateTransaction(
      "getAllCrimes",
      startKey,
      endKey
    );

    if (!result || result.length === 0) {
      console.log("❌ No crime reports found on the blockchain.");
      return res.status(404).json({ error: "No crime reports found" });
    }

    const parsed = JSON.parse(result.toString()); // Convert result to JSON
    res.json(parsed); // Send the crime reports to the client

    gateway.disconnect(); // Disconnect from Fabric after processing
  } catch (error) {
    console.error("❌ Error retrieving data from blockchain:", error.message);
    res.status(500).json({
      error: "Failed to fetch from blockchain",
      details: error.message,
    });
  }
}); */

app.get("/crime/:id", async (req, res) => {
  const crimeId = req.params.id;
  console.log(`Fetching crime report for ID: ${crimeId}`); // Log the ID being queried

  try {
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    const gateway = new Gateway();
    await gateway.connect(JSON.parse(fs.readFileSync(ccpPath, "utf8")), {
      wallet,
      identity: "appUser",
      discovery: { enabled: true, asLocalhost: true },
    });

    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    const result = await contract.evaluateTransaction("readCrime", crimeId);

    if (result) {
      console.log(`Crime data found: ${result.toString()}`); // Log the result for debugging
      res.json({
        crimeId,
        data: result.toString(),
        message:
          "This data is retrieved from the blockchain and must be verified against the source system for accuracy and consistency.",
      });
    } else {
      console.error(`No data found for Crime ID: ${crimeId}`); // Log if no result is found
      res
        .status(404)
        .json({ error: `Crime report not found for ID: ${crimeId}` });
    }

    gateway.disconnect();
  } catch (error) {
    console.error(`Error fetching crime record: ${error.message}`);
    res.status(500).json({
      error:
        "An error occurred while fetching the crime record: " + error.message,
    });
  }
});

app.get("/blockchain/reports", async (req, res) => {
  // Fetch user identity or default to 'org1-admin'
  const userIdentity = req.query.userIdentity || "org1-admin";
  console.log(`Checking identity for: ${userIdentity}`);

  // Fetch pagination keys (startKey, endKey)
  const startKey = req.query.startKey || "0"; // Default to '0' if not provided
  const endKey = req.query.endKey || "999"; // Default to '999' if not provided

  try {
    const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP";
    const gatewayResponse = await connectToFabric(userIdentity, orgMSP);
    if (!gatewayResponse.success) {
      return res.status(500).json({ error: "Failed to connect to Fabric" });
    }

    const gateway = gatewayResponse.gateway;
    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    const identityToRbId = {
      Mahay: 2,
      Buenavista: 1,
      "org1-admin": 2, // Add mapping for org1-admin
      "org2-admin": 1, // Add mapping for org2-admin
      // Add more mappings as needed
    };

    const rb_id = identityToRbId[userIdentity] || null; // Default to null if not found

    if (rb_id === null) {
      return res.status(400).json({ error: "Invalid userIdentity" });
    }
    console.log(`Filtering reports for rb_id: ${rb_id}`);
    // Call the Fabric method to fetch crime reports with startKey, endKey for pagination and filtered by rb_id
    const result = await contract.evaluateTransaction(
      "getAllCrimes",
      rb_id.toString(),
      startKey,
      endKey
    );

    if (!result || result.length === 0) {
      console.log(`❌ No crime reports found for rb_id = ${rb_id}`);
      return res.status(404).json({ error: "No crime reports found" });
    }

    const parsed = JSON.parse(result.toString()); // Convert result to JSON
    res.json(parsed); // Send the crime reports to the client

    gateway.disconnect(); // Disconnect from Fabric after processing
  } catch (error) {
    console.error("❌ Error retrieving data from blockchain:", error.message);
    res.status(500).json({
      error: "Failed to fetch from blockchain",
      details: error.message,
    });
  }
});

/*// GET route to fetch all crime reports from the blockchain
app.get("/blockchain/reports", async (req, res) => {
  // Fetch user identity or default to 'org1-admin'
  const userIdentity = req.query.userIdentity || "org1-admin";
  console.log(`Checking identity for: ${userIdentity}`);

  // Fetch pagination keys (startKey, endKey)
  const startKey = req.query.startKey || "0"; // Default to '0' if not provided
  const endKey = req.query.endKey || "999"; // Default to '999' if not provided

  try {
    const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP";
    const gatewayResponse = await connectToFabric(userIdentity, orgMSP);
    if (!gatewayResponse.success) {
      return res.status(500).json({ error: "Failed to connect to Fabric" });
    }

    const gateway = gatewayResponse.gateway;
    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    // Call the Fabric method to fetch crime reports with startKey and endKey for pagination
    const result = await contract.evaluateTransaction(
      "getAllCrimes",
      startKey,
      endKey
    );

    if (!result || result.length === 0) {
      console.log("❌ No crime reports found on the blockchain.");
      return res.status(404).json({ error: "No crime reports found" });
    }

    const parsed = JSON.parse(result.toString()); // Convert result to JSON
    res.json(parsed); // Send the crime reports to the client

    gateway.disconnect(); // Disconnect from Fabric after processing
  } catch (error) {
    console.error("❌ Error retrieving data from blockchain:", error.message);
    res.status(500).json({
      error: "Failed to fetch from blockchain",
      details: error.message,
    });
  }
});*/

// ✅ Counting tanods on each assignment
app.get("/assignments/count", (req, res) => {
  const query = `
    SELECT tanod_id, assigned_to, COUNT(*) AS count
    FROM assignments
    GROUP BY tanod_id, assigned_to
  `;

  mysqlConnection.query(query, (err, results) => {
    if (err) {
      console.error("❌ Error fetching assignment counts:", err);
      return res.status(500).json({ error: "Database error" });
    }
    res.json(results); // Sends the count along with tanod_id and tanod_name
  });
});

app.post("/assigned", async (req, res) => {
  const {
    crimeId,
    tanodId,
    anonyname,
    description,
    status,
    category,
    assignedTo,
    assignedAt,
    mediaLink,
    userIdentity,
  } = req.body;

  if (!crimeId || !tanodId) {
    return res.status(400).json({ error: "crimeId and tanodId are required" });
  }

  console.log(`Assigning Tanod ID ${tanodId} to Crime ID ${crimeId}`);

  try {
    const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP";
    const gatewayResponse = await connectToFabric(userIdentity, orgMSP);

    if (!gatewayResponse.success) {
      return res.status(500).json({ error: "Failed to connect to Fabric" });
    }

    const gateway = gatewayResponse.gateway;
    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");

    // Send the full report data to Fabric
    await contract.submitTransaction(
      "assignedCrime",
      String(crimeId),
      String(tanodId),
      String(anonyname),
      String(description),
      String(status),
      String(assignedTo),
      String(assignedAt),
      String(category),
      String(mediaLink)
    );

    console.log("📨 Full assignment submitted to Fabric");
    res.json({
      message: "✅ Report assigned successfully",
      assignedTo: assignedTo,
      assignedAt: assignedAt,
    });
    gateway.disconnect();
  } catch (fabricError) {
    console.error("❌ Fabric submit error:", fabricError.message);
    res
      .status(500)
      .json({ error: `Failed to submit to Fabric: ${fabricError.message}` });
  }
});

app.get("/assigned-crimes", async (req, res) => {
  try {
    // Connect to Fabric using the user identity and organization
    const userIdentity = req.query.userIdentity || "Mahay"; // Default to 'Mahay' if not provided
    const orgMSP = userIdentity === "Mahay" ? "Org1MSP" : "Org2MSP"; // Set OrgMSP based on user identity
    const gatewayResponse = await connectToFabric(userIdentity, orgMSP); // Use the session's user identity
    if (!gatewayResponse.success) {
      return res.status(500).json({ error: "Failed to connect to Fabric" });
    }

    const gateway = gatewayResponse.gateway;

    // Check if gateway is valid and connected
    if (!gateway || !gateway.getNetwork) {
      return res
        .status(500)
        .json({ error: "Failed to get network from Fabric Gateway" });
    }

    const network = await gateway.getNetwork("mychannel");
    const contract = network.getContract("app");
    // Call the getAllAssignedCrimes function from the chaincode
    const result = await contract.evaluateTransaction("getAllAssignedCrimes");

    // Parse the result and send it to the frontend
    const assignedCrimes = JSON.parse(result.toString());

    res.json(assignedCrimes); // Send the data to the frontend

    gateway.disconnect();
  } catch (error) {
    console.error("Error retrieving assigned crimes:", error);
    res.status(500).json({ error: error.message });
  }
});

// ✅ Assign Tanod to Crime Report
app.post("/assign", async (req, res) => {
  const { crimeId, tanodId } = req.body;

  if (!crimeId || !tanodId) {
    return res.status(400).json({ error: "crimeId and tanodId are required" });
  }
  console.log(`Assigning Tanod ID ${tanodId} to Crime ID ${crimeId}`);

  mysqlConnection.query(
    "SELECT t.username, c.description, c.status, c.category, c.date FROM tanod_users t JOIN crime_reports c ON c.crime_id = ? WHERE t.id = ?",
    [crimeId, tanodId],
    (err, result) => {
      if (err || result.length === 0) {
        console.error("Tanod fetch error:", err);
        return res
          .status(500)
          .json({ error: "Tanod or Crime Report not found" });
      }

      const tanodUsername = result[0].username;
      const status = result[0].status;
      const crimeDescription = result[0].description;
      const category = result[0].category;
      const reportedDate = result[0].date;

      // Check if the crime has already been assigned to the tanod
      mysqlConnection.query(
        "SELECT * FROM assignments WHERE crime_id = ? AND tanod_id = ?",
        [crimeId, tanodId],
        (checkErr, checkResult) => {
          if (checkErr) {
            console.error("Check assignment error:", checkErr);
            return res.status(500).json({ error: "Error checking assignment" });
          }

          if (checkResult.length > 0) {
            // If already assigned, return an error
            return res.status(400).json({
              error:
                "This crime report has already been assigned to this tanod",
            });
          }

          // Proceed to insert the assignment into the assignments table
          mysqlConnection.query(
            "INSERT INTO assignments (crime_id, tanod_id, assigned_to, assignReport, status, category, date, assigned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
              crimeId,
              tanodId,
              tanodUsername,
              crimeDescription,
              status,
              category,
              reportedDate,
              true, // Set assigned to true
            ],
            (insertErr) => {
              if (insertErr) {
                console.error("Insert error:", insertErr);
                return res.status(500).json({ error: "Insert failed" });
              }

              // Return the success response with the tanod's name and message
              res.json({
                message: "Tanod assigned",
                tanodAssignedTo: tanodUsername,
              });
            }
          );
        }
      );
    }
  );
});
/*
// Check if a tanod is already assigned to the report (crime_id)
app.get("/check-assignment", (req, res) => {
  const { crimeId, tanodId } = req.query;

  // Query the assignments table
  const query = "SELECT * FROM assignments WHERE crime_id = ? AND tanod_id = ?";
  mysqlConnection.query(query, [crimeId, tanodId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: "Error checking assignment" });
    }
    if (result.length > 0) {
      return res.status(200).json({ assigned: true });
    } else {
      return res.status(200).json({ assigned: false });
    }
  });
});
// ✅ Get all assignments
app.get("/assignments", (req, res) => {
  const query = `
    SELECT *
    FROM assignments 
  `;

  mysqlConnection.query(query, (err, results) => {
    if (err) {
      console.error("Fetch assignments failed:", err);
      return res.status(500).json({ error: "Database error" });
    }
    res.json(results); // Send the list of assignments
  });
});

// ✅ Get all assignments for a specific Tanod
app.get("/assign", (req, res) => {
  const username = req.query.user;

  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  mysqlConnection.query(
    "SELECT * FROM assignments WHERE assigned_to = ?",
    [username],
    (err, results) => {
      if (err) {
        console.error("Fetch assignments failed:", err);
        return res.status(500).json({ error: "Database error" });
      }

      res.json(results);
    }
  );
}); */

// ✅ Serve server.html at root
app.get("/barangay", (req, res) => {
  res.sendFile(path.join(__dirname, "UI", "dist", "index.html"));
});

http.createServer(app).listen(3000, '0.0.0.0', () => {
  console.log("http Server running on http://localhost:3000");
});

// HTTPS Server
/* const sslServer = https.createServer(
  {
    key: fs.readFileSync("../ssl/key.pem", "utf8"),
    cert: fs.readFileSync("../ssl/cert.pem", "utf8"),
  },
  app
); */

/*sslServer.listen(3001, () => {
  console.log("HTTPS Server running on https://localhost:3001");
});*/

// Set up rate limiter for the register route to avoid brute-force attacks
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // Limit to 3 requests per window
  message: "Too many registration attempts, please try again later",
});

// Registration of tanod users
app.post("/register", registerLimiter, (req, res) => {
  let {
    username,
    password,
    userIdentity,
    firstName,
    lastName,
    address,
    contactNumber,
    startDate,
    emergencyContact,
  } = req.body;

  console.log(`Registering user: ${username} with identity: ${userIdentity}`); // Log the registration attempt

  // Basic presence check
  if (!username || !password || !userIdentity) {
    return res
      .status(400)
      .json({ error: "Username, password, and identity required" });
  }

  // Sanitize inputs to prevent XSS
  username = validator.trim(username);
  password = validator.trim(password);
  userIdentity = validator.trim(userIdentity);

  // Validate format
  if (!validator.isAlphanumeric(username)) {
    return res.status(400).json({ error: "Username must be alphanumeric" });
  }

  if (!validator.isLength(password, { min: 6, max: 50 })) {
    return res
      .status(400)
      .json({ error: "Password must be between 6 to 50 characters" });
  }

  // Map userIdentity to rb_id
  const identityToRbId = {
    "org1-admin": 2,
    "org2-admin": 1,
  };

  const rb_id = identityToRbId[userIdentity] || null; // Default to null if not found
  if (!rb_id) {
    return res.status(400).json({ error: "Invalid user identity" });
  }

  // Check if the username already exists using parameterized query to avoid SQL injection
  const checkQuery = "SELECT * FROM tanod_users WHERE username = ?";
  mysqlConnection.query(checkQuery, [username], (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Database error" });
    }
    if (results.length > 0) {
      return res.status(400).json({ error: "Username already taken" });
    }

    // Hash the password before saving it
    bcrypt.hash(password, 10, (err, hash) => {
      if (err) return res.status(500).json({ error: "Hashing error" });

      // Begin Transaction to ensure both queries are executed together
      mysqlConnection.beginTransaction((err) => {
        if (err) {
          return res.status(500).json({ error: "Transaction start error" });
        }

        // Insert the new user into the database using parameterized queries
        const insertUserQuery =
          "INSERT INTO tanod_users (username, password, rb_id) VALUES (?, ?, ?)";
        
        mysqlConnection.query(
          insertUserQuery,
          [username, hash, rb_id],
          (err, userResult) => {
            if (err) {
              return mysqlConnection.rollback(() => {
                res.status(500).json({ error: "User insert error" });
              });
            }

            // Insert into tanod_information after successful user insertion
            const insertInfoQuery =
              "INSERT INTO tanod_information (first_name, last_name, address, contact_number, start_date, emergency_contact, tanod_id) VALUES (?, ?, ?, ?, ?, ?, ?)";

            const tanodId = userResult.insertId; // Get the inserted user's ID

            mysqlConnection.query(
              insertInfoQuery,
              [
                firstName,
                lastName,
                address,
                contactNumber,
                startDate,
                emergencyContact,
                tanodId,
              ],
              (err) => {
                if (err) {
                  return mysqlConnection.rollback(() => {
                    res.status(500).json({ error: "Tanod info insert error" });
                  });
                }

                // Commit the transaction if both queries succeed
                mysqlConnection.commit((err) => {
                  if (err) {
                    return mysqlConnection.rollback(() => {
                      res.status(500).json({ error: "Commit error" });
                    });
                  }
                  res.status(200).json({ message: "User registered successfully" });
                });
              }
            );
          }
        );
      });
    });
  });
});
// Delete a tanod user and their information
app.delete("/tanods/:id", (req, res) => {
  const { id } = req.params;

  // Begin transaction to ensure both tables are updated atomically
  mysqlConnection.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ error: "Transaction start error" });
    }

    // Delete from tanod_information table
    const deleteInfoQuery = "DELETE FROM tanod_information WHERE tanod_id = ?";
    mysqlConnection.query(deleteInfoQuery, [id], (err, result) => {
      if (err) {
        return mysqlConnection.rollback(() => {
          res
            .status(500)
            .json({ error: "Error deleting from tanod_information table" });
        });
      }

      // Delete from tanod_users table
      const deleteUserQuery = "DELETE FROM tanod_users WHERE id = ?";
      mysqlConnection.query(deleteUserQuery, [id], (err) => {
        if (err) {
          return mysqlConnection.rollback(() => {
            res
              .status(500)
              .json({ error: "Error deleting from tanod_users table" });
          });
        }

        // Commit the transaction if both queries are successful
        mysqlConnection.commit((err) => {
          if (err) {
            return mysqlConnection.rollback(() => {
              res.status(500).json({ error: "Transaction commit error" });
            });
          }

          // Successfully deleted both records
          res.status(200).json({ message: "Tanod deleted successfully" });
        });
      });
    });
  });
});

app.post("/login-barangay", async (req, res) => {
  const { username, password, userIdentity } = req.body;

  // Validate input using validator package
  if (!validator.isAlphanumeric(username)) {
    return res.status(400).json({ error: "Username must be alphanumeric" });
  }
  if (!validator.isLength(password, { min: 6 })) {
    return res
      .status(400)
      .json({ error: "Password must be at least 6 characters long" });
  }
  if (!userIdentity || !validator.isLength(userIdentity, { min: 3 })) {
    return res.status(400).json({
      error: "User identity must be provided and at least 3 characters long",
    });
  }

  // Sanitize the input to prevent XSS or malicious data
  const sanitizedUsername = validator.escape(username);
  const sanitizedUserIdentity = validator.escape(userIdentity);

  // Log sanitized data (do not log sensitive info like password)
  console.log(
    `Logging in user: ${sanitizedUsername} with identity: ${sanitizedUserIdentity}`
  );

  // Check if the userIdentity matches either Mahay or Buenavista
  let expectedUsername;
  let expectedPassword;

  if (sanitizedUserIdentity === "org1-admin") {
    expectedUsername = "mahay";
    expectedPassword = "brgymahay123";
  } else if (sanitizedUserIdentity === "org2-admin") {
    expectedUsername = "buenavista";
    expectedPassword = "brgybuenavista";
  } else {
    return res.status(400).json({ error: "Invalid user identity" });
  }

  // Check if username and password match the expected ones based on the userIdentity
  if (sanitizedUsername === expectedUsername) {
    // Simulate fetching the hashed password (replace with decentralized logic)
    const storedHashedPassword = await getStoredPasswordForUsername(
      sanitizedUsername
    );

    // Compare the password with the stored hashed password
    const passwordMatch = bcrypt.compare(password, storedHashedPassword);

    if (passwordMatch) {
      // Store user identity in the session (you can store more info as needed)
      req.session.userIdentity = sanitizedUserIdentity;

      // Optionally, you can store other user data in the session
      req.session.username = sanitizedUsername;

      res.json({
        success: true,
        message: "Login successful",
        userIdentity: req.session.userIdentity, // Return the session identity
      });
    } else {
      res.status(401).json({ error: "Invalid username or password" });
    }
  } else {
    res.status(401).json({ error: "Invalid username or password" });
  }
});

// Function to simulate getting a hashed password (replace with your decentralized storage or logic)
async function getStoredPasswordForUsername(username) {
  // Here we mock the password hashing process (replace with actual decentralized logic)
  // In a real-world scenario, this would fetch data from your decentralized ledger or another system
  if (username === "mahay") {
    return bcrypt.hash("brgymahay123", 10); // Mocked password hash for 'brgymahay123'
  } else if (username === "buenavista") {
    return bcrypt.hash("brgybuenavista", 10); // Mocked password hash for 'brgybuenavista'
  }
  return null;
}

// Login endpoint
app.post("/login", (req, res) => {
  const { username, password, userIdentity } = req.body;
  if (!username || !password) {
    return res.json({ error: "Username and password required" });
  }

  console.log(`Logging in user: ${username} with identity: ${userIdentity}`);
  // Map userIdentity to rb_id (You can expand this if needed)
  const identityToRbId = {
    Mahay: 2,
    Buenavista: 1,
  };

  const rb_id = identityToRbId[userIdentity] || null; // Default to null if not found

  const findUserQuery =
    "SELECT * FROM tanod_users WHERE username = ? AND rb_id = ?";
  mysqlConnection.query(findUserQuery, [username, rb_id], (err, results) => {
    if (err) return res.json({ error: "Database error" });
    if (results.length === 0) {
      return res.json({ error: "User not found" });
    }

    const user = results[0];
    bcrypt.compare(password, user.password, (err, result) => {
      if (err) return res.json({ error: "Error during authentication" });
      if (result) {
        req.session.userIdentity = userIdentity;
        res.json({
          message: "Login successful",
          username: req.session.username,
          userIdentity: req.session.userIdentity,
        });
      } else {
        res.json({ error: "Invalid password" });
      }
    });
  });
});

// Check session endpoint (to validate if the user is logged in)
app.get("/check-session", (req, res) => {
  if (req.session.user) {
    return res.status(200).json({ message: "Session is active", user: req.session.user });
  } else {
    return res.status(401).json({ message: "No active session" });
  }
});

// Logout endpoint
app.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Failed to log out" });
    }
    return res.status(200).json({ message: "Logout successful" });
  });
});

// Get all registered tanods
app.get("/tanods", (req, res) => {
  const userIdentity = req.session.userIdentity;

  console.log(`Fetching tanods for user identity: ${userIdentity}`);

  if (!userIdentity) {
    return res.status(401).json({ error: "Unauthorized, no session found" });
  }

  // Map user identity to rb_id
  const identityToRbId = {
    "org1-admin": 2,
    "org2-admin": 1,
  };

  // Find the corresponding rb_id based on userIdentity
  const rb_id = identityToRbId[userIdentity];

  if (!rb_id) {
    return res
      .status(400)
      .json({ error: "Invalid user identity, no matching rb_id" });
  }

  // Prepare query to fetch tanods based on rb_id
  const query = "SELECT id, username FROM tanod_users WHERE rb_id = ?";

  // Execute the query with the provided rb_id
  mysqlConnection.query(query, [rb_id], (err, results) => {
    if (err) {
      console.error("Error fetching tanods:", err.message);
      return res
        .status(500)
        .json({ error: "Failed to fetch tanods, please try again later" });
    }

    // Send the results as the response
    res.json(results);
  });
});
