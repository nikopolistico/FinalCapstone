<template>
  <div class="container-fluid mt-5 bg-dark text-light p-4 rounded">
    <!-- Nav Tabs for Verified Reports -->
    <ul class="nav nav-tabs mb-4" id="reportTab" role="tablist">
      <!-- Verified Reports Tab -->
      <li class="nav-item" role="presentation">
        <a
          class="nav-link active text-center"
          id="verified-tab"
          data-bs-toggle="tab"
          href="#verified-reports"
          role="tab"
          aria-controls="verified-reports"
          aria-selected="true"
        >
          <i class="bi bi-check-circle me-2"></i> Verified Reports
        </a>
      </li>
    </ul>

    <!-- Tab Content -->
    <div class="tab-content" id="reportTabContent">
      <!-- Verified Reports Content -->
      <div
        class="tab-pane fade show active"
        id="verified-reports"
        role="tabpanel"
        aria-labelledby="verified-tab"
      >
        <div class="card bg-transparent border-light shadow rounded-3 p-3 mb-5 text-light rounded">
          <div class="card-body">
            <h4 class="card-title text-center">Verified Crime Incident Reports</h4>

            <div class="mb-2">
             <div class="text-end">
              <label for="date">Select Date:</label>
              <input class="btn btn-outline-info" type="date" v-model="selectedDate" id="date" />
            </div>
            </div>
            <div class="border border-light mb-3"></div>
            <!-- Check if there are any verified reports -->
            <div v-if="verifiedReports.length > 0">
              <div class="row">
                <!-- Loop through reports and display each as a card -->
                <div v-for="(report, index) in verifiedReports" :key="index" class="col-md-6 mb-4">
                  <div class="report-card card bg-dark text-light">
                    <div class="card-body border border-info rounded p-3">
                      <h5 class="incident-title text-info">Incident Report #: {{ report.crimeId }}</h5>
                      <div class="incident-details">
                        <p class="card-text">
                            <label>Description: </label>
                            <span class="p-4 d-block" style="max-height: 75px; overflow-y: scroll;">
                              {{ report.description }}
                            </span>
                          </p>
                        <p><strong>Status:</strong> <span class="text-success">{{ report.status }}</span></p>
                        <p><strong>Category:</strong> <span>{{ report.category }}</span></p>
                        <p><strong>Date Reported:</strong> {{ report.date }}</p>
                      </div>
                    </div>
                  </div>
                  <div class="text-center mt-3">
                  <button @click="printReports" class="btn btn-secondary">
                    <i class="bi bi-printer me-2"></i> Print Verified Reports
                  </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Display message if no verified reports -->
            <div v-else>
              <p class="text-danger">No reported verified crimes.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bi{
  background-color: transparent;
}
</style>

<script>
import axios from "axios";

export default {
  name: "ReportList",
  data() {
    return {
      reports: [], // Array to hold reports data
      userIdentity: "", // Placeholder for user identity
      selectedDate: null, // Date selected from the date picker
    };
  },
  computed: {
    // Filter Verified reports
    verifiedReports() {
      // If no date is selected, return all "verified" category reports
      if (!this.selectedDate) {
        return this.reports.filter((report) => report.status === 'verified');
      }

      // Extract date part from report.date (ignore time) and compare with selected date
      return this.reports.filter((report) => {
        const reportDate = report.date.split(' ')[0]; // Extract the date part (YYYY-MM-DD)
        return (
          report.status === 'verified' &&
          reportDate === this.selectedDate
        );
      });
    },
  },
  methods: {

    printReports() {
      const printContent = document.querySelector('.report-card').innerHTML;
      const printWindow = window.open('', 'height=600,width=800');

      // Ensure printContent is not null or undefined before attempting to print
      if (printContent) {
        printWindow.document.write('<html><head><title>Print Verified Reports</title>');
        printWindow.document.write('<style>');
        printWindow.document.write('body { font-family: Arial, sans-serif; margin: 20px; }');
        printWindow.document.write('.report-card { padding: 15px; background-color: #f9f9f9; margin-bottom: 10px; border: 1px solid #ddd; }');
        printWindow.document.write('.incident-title { font-size: 1.25rem; font-weight: bold; color: #343a40; }');
        printWindow.document.write('.incident-details p { font-size: 1rem; color: #333; }');
        printWindow.document.write('</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContent);
        printWindow.document.write('</body></html>');
        printWindow.document.close();

        printWindow.print();
        printWindow.close();
      } else {
        console.error('Content to print not found');
      }
    },

    // Get the base API URL
    getApiBase() {
      const isNgrok = location.hostname.includes("ngrok");
      return isNgrok ? `http://${location.hostname}` : "http://localhost:3000";
    },

    // Fetch the user identity from the backend
    async fetchUserIdentity() {
      const apiBase = this.getApiBase(); // Get the base API URL
      try {
        // Fetch user identity from the backend API
        const response = await axios.get(`${apiBase}/get-identity-session`, {
          withCredentials: true,
        });
        if (response.status === 200) {
          this.userIdentity = response.data.userIdentity;
          console.log("User Identity:", this.userIdentity);

          // After fetching user identity, fetch reports
          this.fetchReports();
        } else {
          console.error("Failed to retrieve user identity:", response.data.message);
        }
      } catch (error) {
        console.error("Error fetching user identity:", error);
      }
    },

    // Fetch reports from the backend API
    async fetchReports() {
      const apiBase = this.getApiBase(); // Get the base API URL
      const userIdentity = this.userIdentity; // User identity should already be available here

      try {
        if (!userIdentity) {
          console.error("User identity is not available");
          return;
        }

        // Fetch crime reports based on the user identity
        const response = await axios.get(`${apiBase}/blockchain/reports/?userIdentity=${encodeURIComponent(userIdentity)}`, {
          withCredentials: true, // Include cookies with the request
        });

        if (response.status === 200) {
          this.reports = response.data; // Assign the fetched reports data
          console.log("Fetched Reports:", this.reports);
        } else {
          console.error("Failed to fetch reports");
        }
      } catch (error) {
        console.error("Error fetching reports:", error);
      }
    },
  },
  mounted() {
    // Fetch user identity first when the component is mounted
    this.fetchUserIdentity();
  },
};
</script>
