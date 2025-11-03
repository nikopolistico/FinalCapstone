<template>
  <div class="container mt-5 bg-dark text-light p-4 rounded">
    <!-- View Reports Header Card -->
    <div class="card bg-transparent text-light shadow p-3 mb-5 rounded-3">
      <div class="card-header bg-dark text-light">
        <h3>📋 View Reports</h3>
      </div>
    </div>
    <nav class="nav nav-tabs" id="nav-tab" role="tablist">
      <a class="nav-link active" id="nav-assign-tab" data-bs-toggle="tab" href="#nav-assign" role="tab" aria-controls="nav-assign" aria-selected="true">Assigned Reports</a>
      <a class="nav-link" id="nav-unassign-tab" data-bs-toggle="tab" href="#nav-unassign" role="tab" aria-controls="nav-unassign" aria-selected="false">Unassigned Reports</a>
    </nav>

    <!-- Report Cards in Two Columns -->
    <div class="tab-content mt-4" id="nav-tabContent">

        <!-- Assigned Reports Tab -->
        <div class="tab-pane fade show active" id="nav-assign" role="tabpanel" aria-labelledby="nav-assign-tab">
          <div class="row row-cols-1 row-cols-md-2">
            <div v-for="(report, index) in assignedReports" :key="index" class="col-md-6 col-lg-6">
              <div class="card bg-transparent border border-info text-light shadow p-3 mb-5 rounded-3">
                <div class="card-header">
                  <h4 class="text-info">CrimeId: {{ report.crimeId }}</h4>
                </div>
                <div class="card-body">
                  <h5 class="card-title"><label>Anonymized Name: </label>{{ report.anonyname }}</h5>
                  <p class="card-text">
                    <label>Description: </label>
                    <span class="p-4 d-block" style="max-height: 75px; overflow-y: scroll;">
                      {{ report.description }}
                    </span>
                  </p>
                  <p class="card-text mb-2">
                    <label>Status: </label>
                    <span class="text-danger fw-bold p-2">{{ report.status }}</span>
                  </p>
                  <div class="card-footer text-muted assigned-info">
                    <p class="mb-1 text-white"><span class="text-success">Assigned to: </span>{{ report.assignedTo }}</p>
                    <p class="mb-0 text-white"><span class="text-success">Assigned at: </span>{{ report.assignedAt }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Unassigned Reports Tab -->
        <div class="tab-pane fade" id="nav-unassign" role="tabpanel" aria-labelledby="nav-unassign-tab">
          <div class="row row-cols-1 row-cols-md-2">
            <div v-for="(report, index) in unassignedReports" :key="index" class="col-md-6 col-lg-6">
              <div class="card bg-transparent border border-info text-light shadow p-3 mb-5 rounded-3">
                <div class="card-header">
                  <h4 class="text-info">CrimeId: {{ report.crimeId }}</h4>
                </div>
                <div class="card-body">
                  <h5 class="card-title"><label>Anonymized Name: </label> <strong> {{ report.anonyname }}</strong></h5>
                  <p class="card-text">
                    <label>Description: </label>
                    <span class="p-4 d-block shadow" style="max-height: 75px; overflow-y: scroll;">
                      {{ report.description }}
                    </span>
                  </p>
                  <p class="card-text mb-2">
                    <label>Status: </label>
                    <span class="text-danger fw-bold p-2">{{ report.status }}</span>
                  </p>
                  <div v-if="!isAssigned(report.crimeId)" class="d-flex align-items-center" style="border:3px solid #007bff; background:transparent; padding:16px; border-radius:8px; margin:8px 0; z-index:1000; position:relative;">
                    <label for="tanod-select" class="me-2">Assign Tanod: </label>
                    <select
                      v-model="selectedTanod[report.crimeId]"
                      @change="assignedTanod(report, selectedTanod[report.crimeId])"
                      class="form-select form-select-sm ms-2 text-white bg-dark"
                      id="tanod-select"
                    >
                      <option value="">Select tanod</option>
                      <option v-for="tanod in tanods" :value="JSON.stringify({ id: tanod.id, name: tanod.username })" :key="tanod.id">
                        {{ tanod.username }}
                      </option>
                    </select>
                  </div>
                  <!-- Success message after assignment -->
                  <div v-if="report.assignmentStatus" class="alert alert-success mt-3">
                    {{ report.assignmentStatus }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

    </div>

  </div>
</template>


<style scoped>
/* Ensure the modal takes the full screen and center content */
.small-img {
  max-width: 200px; /* Set a maximum width for the images/videos */
  max-height: 200px; /* Set a maximum height for the images/videos */
  object-fit: cover; /* Ensure the media covers the area without distortion */
  margin-bottom: 15px; /* Add some space below each media item */
}
.media-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
}

/* Center the content inside each column */
.col {
  display: flex;
  justify-content: center;
  align-items: center;
}

/* Apply a fixed size and center images/videos inside the modal */
.media-media {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
</style>

<script>
import axios from 'axios';
import { reactive } from 'vue';

export default {
  name: 'AssigningTanod',
  data() {
    return {
      tanods: [], // To store tanods
      reports: [], // To store crime reports
      selectedTanod: reactive({}), // Track selected tanods by crimeId
      userIdentity: '', // Placeholder for user identity
      assignedCrimes: [], // To store assigned crimes
    };
  },
  async created() {
    await this.fetchTanods(); // Fetch tanods list
    await this.fetchAssignedCrimes(); // Fetch assigned crimes
    await this.fetchUserIdentity(); // Fetch user identity for API calls
    await this.fetchReports(); // Fetch reports for display
  },
  computed: {
    // Filter reports to get assigned ones
    assignedReports() {
      return this.reports.filter(report => this.isAssigned(report.crimeId));
    },
    // Filter reports to get unassigned ones
    unassignedReports() {
      return this.reports.filter(report => !this.isAssigned(report.crimeId));
    },
  },
  methods: {
    // Fetch base API URL
    getApiBase() {
      const isNgrok = location.hostname.includes("ngrok");
      return isNgrok ? `http://${location.hostname}` : "http://localhost:3000";
    },

    // Fetch crime reports from the backend API
    async fetchReports() {
      const apiBase = this.getApiBase();
      const userIdentity = this.userIdentity;

      try {
        if (!userIdentity) {
          console.error("User identity is not available");
          return;
        }

        const response = await axios.get(
          `${apiBase}/blockchain/reports?userIdentity=${encodeURIComponent(userIdentity)}`,
          { withCredentials: true }
        );

        if (response && Array.isArray(response.data)) {
          this.reports = response.data;
        } else {
          console.error("Invalid response format:", response.data);
        }
      } catch (err) {
        console.error('Fetch reports failed:', err);
      }
    },

    // Fetch the assigned crime data from the backend
    async fetchAssignedCrimes() {
      try {
        const response = await fetch('http://localhost:3000/assigned-crimes');
        const data = await response.json();
        this.assignedCrimes = data; // Update assigned crimes data
        console.log(this.assignedCrimes); // Log for debugging
      } catch (error) {
        console.error('Error fetching assigned crimes:', error);
      }
    },

    // Fetch user identity from the backend
    async fetchUserIdentity() {
      try {
        const response = await axios.get('http://localhost:3000/get-identity-session', {
          withCredentials: true,
        });

        if (response.status === 200) {
          this.userIdentity = response.data.userIdentity;
          console.log("User Identity:", this.userIdentity);
        } else {
          console.error("Failed to retrieve user identity:", response.data.message);
        }
      } catch (error) {
        console.error("Error fetching user identity:", error);
      }
    },

    // Fetch tanods from the backend API
    async fetchTanods() {
      try {
        const resTanods = await fetch(`http://localhost:3000/tanods?userIdentity=${this.userIdentity}`, {
          method: 'GET',
          credentials: 'include' // Include cookies for session management
        });
        if (!resTanods.ok) {
          throw new Error('Network response was not ok');
        }

        this.tanods = await resTanods.json(); // Store the fetched tanods in the tanods array
      } catch (error) {
        console.error('Fetch tanods failed:', error);
      }
    },

    // Check if the report is already assigned to a tanod
    isAssigned(crimeId) {
      return this.assignedCrimes.some(assignedCrimes => assignedCrimes.assignedCrimeId === crimeId);
    },

    // Assign a Tanod to a report
    async assignedTanod(report, selectedValue) {
      if (this.isAssigned(report.crimeId)) {
        alert(`This report is already assigned to ${this.getAssignedTo(report.crimeId)}!`);
        return;
      }

      try {
        const tanodData = JSON.parse(selectedValue);

        const crimeId = report.crimeId;
        const tanodId = tanodData.id;

        const requestData = {
          crimeId: crimeId,
          tanodId: tanodId,
          anonyname: report.anonyname,
          description: report.description,
          status: report.status,
          category: report.category,
          assignedTo: tanodData.name,
          assignedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
          mediaLink: report.mediaLink,
          userIdentity: this.userIdentity,
        };

        const res = await axios.post('http://localhost:3000/assigned', requestData);

        if (res.status === 200) {
          report.assignedTo = tanodData.name;
          report.assignedAt = requestData.assignedAt;
           // Add success message to the report (it can be shown in the template)
          report.assignmentStatus = `Successfully assigned to ${tanodData.name} on ${new Date().toLocaleString()}`;

          this.selectedTanod[report.crimeId] = tanodData;
        } else {
          alert(res.data.error || 'Assignment failed');
        }
      } catch (error) {
        console.error('Assignment error:', error);
        alert('Error occurred during assignment: ' + error.message);
      }
    },
  },
};
</script>
