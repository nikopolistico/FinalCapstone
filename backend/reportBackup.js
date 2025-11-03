import isGibberish from "is-gibberish";

// Function to filter the report based on whether it's gibberish or meaningful
function filterReport(report) {
  // Check if the report is gibberish using the 'is-gibberish' package
  if (isGibberish(report)) {
    return "This report is invalid due to lack of meaningful content.";
  }

  // Further validation to check if the report is too short to be considered meaningful
  if (report.trim().length < 10) {
    return "This report is too short to be meaningful.";
  }

  // If the report passes the gibberish check and is sufficiently long, return it as valid
  return report;
}

// Example usage
const report1 = "I get an kaon didto tapos giluba rag kalit si kaloy"; // Semi-coherent, might be considered gibberish
const report2 = "jujujujusdsdsdsdsd"; // Random gibberish
const report3 = "dasjbdsabd uoasbdbsadusnbaodnasodnsadnosadsnadsa"; // Random gibberish
const report4 = "Nakita ako ng mga kawatan dito sa barangay namin."; // Meaningful and valid report

console.log(filterReport(report1)); // Output: "This report is invalid due to lack of meaningful content."
console.log(filterReport(report2)); // Output: "This report is invalid due to lack of meaningful content."
console.log(filterReport(report3)); // Output: "This report is invalid due to lack of meaningful content."
console.log(filterReport(report4)); // Output: "Nakita ako ng mga kawatan dito sa barangay namin."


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
      Sangay: 1,
      Mahay: 2,
    };

    const rb_id = identityToRbId[userIdentity] || null; // Default to null if not found

    const crimeCategory = classifyCrime({ description });
    // If the crimeCategory is null (invalid), return a 400 error
    if (!crimeCategory) {
      return res.status(400).json({
        error:
          "Invalid crime category due to gibberish or unclassifiable content.",
      });
    }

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
