<template>
  <div class="container mt-5 bg-transparent text-white">
    <h2 class="text-center">History of Barangay</h2>

    <!-- Search Bar -->
    <div class="mb-4">
      <div class="input-group">
        <input
          type="text"
          v-model="searchQuery"
          class="form-control"
          placeholder="Search by crime ID..."
          @input="fetchCrimeReports"
        />
        <button class="btn btn-primary" @click="fetchCrimeReports">Search</button>
      </div>
    </div>

    <!-- Crime Report History -->
    <div v-if="crimeReports.length">
      <ul class="list-group">
        <li v-for="(report, index) in crimeReports" :key="index" class="list-group-item bg-dark text-white">
          <strong>Crime ID:</strong> {{ report.crimeId }}<br>
          <strong>Date:</strong> {{ report.date }}<br>
          <strong>Description:</strong> {{ report.description }}<br>
          <strong>Status:</strong> {{ report.status }}<br>
          <strong>Category:</strong> {{ report.category }}<br>
          <strong>Assigned To:</strong> {{ report.assignedTo }}<br>
          <strong>Verified:</strong> {{ report.verified ? 'Yes' : 'No' }}
        </li>
      </ul>
    </div>
    <div v-else>
      <p class="text-center text-muted">No reports found.</p>
    </div>

    <!-- Error Message -->
    <div v-if="errorMessage" class="alert alert-danger">
      {{ errorMessage }}
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'HistoryVue',
  data() {
    return {
      searchQuery: '',
      crimeReports: [],
      errorMessage: '', // To store error messages
    };
  },
  methods: {
    async fetchCrimeReports() {
      const crimeId = this.searchQuery;
      console.log('Fetching reports for Crime ID:', crimeId);

      if (!crimeId) {
        this.errorMessage = 'Crime ID is required';
        return;
      }

      this.errorMessage = ''; // Clear any previous error messages
      try {
        const response = await axios.get(`http://localhost:3000/reports?crimeId=${crimeId}`);

        // Check if the response is an array and contains data
        if (response.status === 200 && Array.isArray(response.data)) {
          this.crimeReports = response.data;
          console.log('Fetched reports:', this.crimeReports);
        } else {
          this.crimeReports = [];
          this.errorMessage = 'No reports found for the given crime ID.';
        }
      } catch (error) {
        console.error('Error fetching crime reports:', error);
        this.crimeReports = [];
        // Display the error message based on the response from the backend
        if (error.response) {
          this.errorMessage = `Error: ${error.response.status} - ${error.response.data.error || error.response.statusText}`;
        } else {
          this.errorMessage = 'An error occurred while fetching the crime reports.';
        }
      }
    },
  },
};
</script>
