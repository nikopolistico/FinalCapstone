<template>
  <div class="container-fluid bg-dark text-light min-vh-100">
    <!-- User Guide Popup -->
    <UserGuide v-if="isVisible" @close-guide="closeGuidePopup" />

    <!-- Header Section -->
    <header class="sticky-top bg-dark bg-opacity-75 border-bottom">
      <div class="d-flex justify-content-between align-items-center p-3">
        <h1 class="text-primary fw-bold mb-0"><i class="bi bi-shield-plus me-3"></i>BlockWatch</h1>
        <nav class="d-none d-md-flex">
          <a href="#" :class="{'text-secondary': activeTab !== 'report', 'text-primary': activeTab === 'report'}" @click="toggleTab('report')" class="px-3 nav-link">
            <i class="bi bi-pencil-square"></i> Write a Report
          </a>
          <a href="#" :class="{'text-secondary': activeTab !== 'guide', 'text-primary': activeTab === 'guide'}" @click="toggleTab('guide')" class="px-3 nav-link">
            <i class="bi bi-question-circle"></i> User Guide
          </a>
        </nav>
      </div>
    </header>

    <!-- Tabs Navigation (Visible on Desktop) -->
    <div class="mt-3 d-none d-md-flex">
      <div class="d-flex gap-3 justify-content-start mx-auto" style="width: 80%;">
        <button class="btn btn-outline-secondary w-20" :class="{'active': activeTab === 'report'}" @click="toggleTab('report')">
          Report an Activity
        </button>
        <button class="btn btn-outline-secondary w-20" :class="{'active': activeTab === 'guide'}" @click="toggleTab('guide')">
          User Guide
        </button>
      </div>
    </div>

    <!-- Report Activity Content -->
    <div v-if="activeTab === 'report'" class="tab-content mt-3 mx-auto" style="width: 80%;">
      <div class="bg-dark text-light p-4 rounded-3 mb-4">
        <h4>File a New Incident Report</h4>
        <p>Your report will be added to the decentralized ledger. Please provide accurate information.</p>

        <div class="mb-3">
          <label for="anonymousName" class="form-label">Your Anonymous Name</label>
          <input v-model="anonymousName" id="anonymousName" type="text" class="form-control custom-input" placeholder="e.g. Witness101" />
        </div>

        <div class="mb-3">
          <label for="incidentDescription" class="form-label">Incident Description</label>
          <textarea v-model="description" id="incidentDescription" rows="4" class="form-control custom-input" placeholder="Describe what happened..."></textarea>
        </div>

        <!-- File Upload -->
        <div class="mt-3">
          <p>Optional</p>
          <label for="file-upload" class="btn btn-primary">
            <i class="bi bi-upload"></i> Upload an Image or Video
          </label>
          <input id="file-upload" type="file" name="file[]" @change="handleFileSelection" multiple class="d-none" />
          <p v-if="uploadStatus">{{ uploadStatus }}</p>

          <!-- Preview Images or Videos -->
          <div v-if="previewUrls.length" class="mt-3">
            <div class="d-flex flex-wrap">
              <div v-for="(url, index) in previewUrls" :key="index" class="me-3 mb-3 position-relative" style="width: 80px; height: 80px;">
                <!-- Image Preview -->
                <img v-if="isImage(url)" :src="url" alt="Preview" class="preview-img" />

                <!-- Video Preview -->
                <video v-else-if="isVideo(url)" :src="url" controls class="preview-img"></video>

                <!-- Remove Preview -->
                <i @click="removePreview(index)" class="bi bi-x-octagon cursor-pointer position-absolute top-0 end-0 text-black"></i>
              </div>
            </div>
          </div>
        </div>

        <!-- Submit Button -->
        <div class="d-flex justify-content-end mt-3">
          <button class="btn btn-primary" @click="submitReport">Submit Report</button>
        </div>
      </div>

      <div v-if="successMessage" class="text-success text-center" role="alert">
        {{ successMessage }}
      </div>

      <div v-if="errorMessage" class="text-danger text-center" role="alert">
        {{ errorMessage }}
      </div>
    </div>

    <!-- User Guide Content -->
    <div v-if="activeTab === 'guide'" class="tab-content mt-3 mx-auto" style="width: 80%;">
      <div class="bg-dark text-light p-4 rounded-3 text-center">
        <button class="btn btn-info" @click="showGuide">Watch Guide</button>
      </div>
    </div>

    <!-- Mobile Navigation Footer -->
    <footer class="d-md-none position-fixed bottom-0 start-0 w-100 bg-dark bg-opacity-75">
      <div class="d-flex justify-content-around p-3">
        <a href="#" :class="{'text-secondary': activeTab !== 'report', 'text-primary': activeTab === 'report'}" @click="toggleTab('report')" class="px-3 text-decoration-none">
          <i class="bi bi-pencil-square"><span class="fs-6">write a report</span></i>
        </a>
        <a href="#" :class="{'text-secondary': activeTab !== 'guide', 'text-primary': activeTab === 'guide'}" @click="toggleTab('guide')" class="px-3 text-decoration-none">
          <i class="bi bi-question-circle"><span class="fs-6">user guide</span></i>
        </a>
      </div>
    </footer>

  </div>
</template>

<style scoped>
/* Custom styles for the inputs */
.custom-input {
  background-color: #202223;
  border: 1px solid white;
  color: white;
}
.bi{
  background-color: transparent;
}
.custom-input::placeholder {
  color: white;
}

.custom-input:focus {
  background-color: #313537;
  border: 1px solid #1193d4;
  outline: none;
}

.cursor{
  cursor: pointer;
}

/* Remove underlines from the navigation links */
.nav-link {
  text-decoration: none;
}

.preview-img {
  width: 100%;  /* Ensures the image/video fits the container */
  height: 100%;  /* Ensures the image/video fits the container */
  object-fit: cover;  /* Maintains the aspect ratio without distortion */
  border: 1px solid white;  /* Optional: Adds a border around the preview */
  border-radius: 4px;  /* Optional: Rounds the corners */
}

.preview-img:hover {
  opacity: 0.8;  /* Optional: Add hover effect */
}
</style>

<script>
import axios from 'axios';
import UserGuide from '@/components/user/UserGuide.vue';
import isGibberish from 'is-gibberish';

export default {
  components: {
    UserGuide,
  },
  data() {
    return {
      successMessage: '',
      errorMessage: '',
      anonymousName: '',
      description: '',
      reports: [],
      searchName: '',
      uploadStatus: '',
      isVisible: false,
      activeTab: 'guide',
      userIdentity: '',
      previewUrls: [], // Array to store URLs of preview images or videos
      uploadedFileNames: [], // Store the file names for removal
    };
  },
  computed: {
    filteredReports() {
      if (!this.searchName.trim()) return this.reports;
      return this.reports.filter(r => r.name.toLowerCase().includes(this.searchName.toLowerCase()));
    },
  },
  methods: {
    filterReport(report) {
      // Check if the report is gibberish using the 'is-gibberish' package
      if (isGibberish(report)) {
        return 'This report is invalid due to lack of meaningful content.';
      }

      // Further validation to check if the report is too short to be considered meaningful
      if (report.trim().length < 10) {
        return 'This report is too short to be meaningful.';
      }

      // If the report passes the gibberish check and is sufficiently long, return it as valid
      return report;
    },
    toggleTab(tab) {
      if (this.activeTab === tab) {
        this.activeTab = '';
      } else {
        this.activeTab = tab;
      }
    },
      getApiBase() {
      const isNgrok = location.hostname.includes("ngrok");
      return isNgrok
        ? `http://${location.hostname}`
        : "http://localhost:3000";
    },
    getStatusClass(status) {
      switch (status) {
        case 'unverified':
          return 'badge bg-primary';
        case 'in progress':
          return 'badge bg-secondary';
        case 'verified':
          return 'badge bg-success';
        default:
          return 'badge bg-light text-dark';
      }
    },
    showGuide() {
      this.isVisible = true;
    },
    closeGuidePopup() {
      this.isVisible = false;
    },
    handleFileSelection(event) {
      const files = event.target.files;  // Get all selected files
      if (!files.length) return;  // No files selected

      // Reset previous preview URLs and file names
      this.previewUrls = [];
      this.uploadedFileNames = [];

      // Create FormData for uploading files
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('file[]', file);  // Append each file to FormData
      });

      // Send the files to the server
      axios.post('http://localhost:3000/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => {
        // Assuming the response contains the URLs of the uploaded files
        this.uploadedFileNames = response.data.fileNames; // Store file names for potential removal
        this.previewUrls = response.data.fileUrls;  // Media links returned by the backend
        this.uploadStatus = 'Files uploaded successfully';
      })
      .catch((error) => {
        this.uploadStatus = 'Error uploading files.';
        console.error(error);
      });
    },

    // Remove file preview
    removePreview(index) {
      const fileName = this.uploadedFileNames[index];

      // Send a request to delete the file from the server
      axios.delete(`http://localhost:3000/delete-file/${fileName}`)
        .then(() => {
          // Remove the preview URL and file name from the arrays
          this.previewUrls.splice(index, 1);
          this.uploadedFileNames.splice(index, 1);
          this.uploadStatus = '';
        })
        .catch(() => {
          this.uploadStatus = 'Error removing file.';
        });
    },

    submitReport() {
      if (!this.anonymousName.trim()) {
        alert('Please enter your anonymous name.');
        return;
      }

      if (!this.description.trim()) {
        alert('Please enter a crime description.');
        return;
      }

      if (isGibberish(this.description)) {
        alert('Please enter a valid description.');
        return;
      }

      const formData = new FormData();
      formData.append('anonyname', this.anonymousName);
      formData.append('description', this.description);
      formData.append('userIdentity', this.userIdentity);

      // Add file(s) to formData
      const fileInput = document.getElementById('file-upload');
      const files = fileInput.files;
      if (files.length > 0) {
        Array.from(files).forEach((file) => {
          formData.append('file[]', file);  // Append each file
        });
      }

      // Send the form data to the server
      axios.post('http://localhost:3000/report', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(() => {
         // Reset form fields after submission
        this.anonymousName = '';
        this.description = '';
        this.previewUrls = [];
        this.uploadedFileNames = [];
        this.uploadStatus = '';

        this.successMessage = 'Report submitted successfully!';

        setTimeout(() => {
          this.successMessage = '';
        }, 3000);  // Clears after 3 seconds
      })
      .catch((error) => {
        this.uploadStatus = 'Error uploading file.';
        this.errorMessage = 'Error submitting report. Please try again.';
        console.error(error);
      });
    },

    async fetchUserIdentity() {

      try {
        const response = await axios.get("http://localhost:3000/get-identity-session", { withCredentials: true });
        this.userIdentity = response.data.userIdentity || '';
        console.log("Fetched user identity:", this.userIdentity);
        if (this.userIdentity) {
          this.fetchReports(this.userIdentity);
        }
      } catch (error) {
        console.error("Error fetching user identity:", error);
      }
    },
    isImage(url) {
      return url.endsWith('.jpg') || url.endsWith('.png') || url.endsWith('.jpeg');
    },

    isVideo(url) {
      return url.endsWith('.mp4') || url.endsWith('.webm');
    },
  },
  mounted() {
    this.fetchUserIdentity();
  },
  watch: {
    userIdentity(newVal) {
      if (newVal) {
        this.fetchReports(newVal);
      }
    },
  },
};
</script>
