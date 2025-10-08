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
    const crimeId = uuidv4();

    // Other logic remains the same...
    const dataHash = generateHash(description, date, status);
    let rb_id = null;

    if (userIdentity === "Mahay") {
      rb_id = 1;
    }
    if (userIdentity === "Buenvista") {
      rb_id = 2;
    }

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
    // Generate hash for the crime data (replace with your actual hashing method)
    const dataHash = generateHash(description, date, status);

    // Retrieve user identity from the database
    const [identityResult] = await mysqlConnection
      .promise()
      .query("SELECT id FROM registeredUser WHERE barangay = ?", [
        userIdentity,
      ]);

    if (identityResult.length === 0) {
      return res.status(404).json({ error: "User identity not found" });
    }

    const identity = identityResult[0].id; // Get user ID from the result

    // Classify the crime based on the description (replace with your actual classification logic)
    const crimeCategory = classifyCrime({ description });

    // Handle multiple file uploads and get their links (assuming uploadFiles returns an array of URLs)
    let mediaLinks = await uploadFiles(req.files.map((file) => file.path));

    console.log("Media Links:", mediaLinks); // Debug: Check uploaded file links

    // Create the clickable IPFS links and store them in `mediaLinks` array
    const clickableLinks = mediaLinks.map((link) => {
      return `https://gateway.pinata.cloud/ipfs/${link}`;
    });
    const mediaLink =
      clickableLinks.length > 0 ? clickableLinks.join(",") : null;

    // Log the final mediaLink to store (as a single string)
    console.log("Final Media Link to store:", mediaLink);

    // Insert the report data into MySQL
    const [insertResult] = await mysqlConnection
      .promise()
      .query(
        "INSERT INTO crime_reports (description, date, status, data_hash, anonyname, rb_id, category, medialink) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          description,
          date,
          status,
          dataHash,
          anonyname,
          identity,
          crimeCategory,
          mediaLink,
        ]
      );

    const insertedId = insertResult.insertId;

    // Retrieve the full report data from MySQL
    const [rows] = await mysqlConnection
      .promise()
      .query("SELECT * FROM crime_reports WHERE crime_id = ?", [insertedId]);

    const record = rows[0]; // Full report record

    console.log("MySQL: report record:", record);

    if (!userIdentity) {
      return res
        .status(400)
        .json({ error: "User identity is not found in the session" });
    }

    try {
      // Connect to Fabric using the user identity and organization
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

      // Send the full report data to Fabric
      await contract.submitTransaction(
        "reportCrime",
        String(record.crime_id),
        String(record.description),
        String(record.date),
        String(record.status),
        String(record.data_hash),
        String(record.anonyname),
        String(record.rb_id),
        String(record.category),
        String(record.medialink)
      );

      console.log("📨 Full report submitted to Fabric:", record);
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

    // Define the rb_id based on the userIdentity
    let rb_id = null;
    if (userIdentity === "Mahay") {
      rb_id = 2; // Fetch records with rb_id = 2 for Mahay
    } else if (userIdentity === "Beunvista") {
      rb_id = 1; // Fetch records with rb_id = 1 for Beunvista
    }

    if (rb_id === null) {
      return res.status(400).json({ error: "Invalid userIdentity" });
    }

    // Call the Fabric method to fetch crime reports with startKey, endKey for pagination and filtered by rb_id
    const result = await contract.evaluateTransaction(
      "getCrimesByRbId",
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
