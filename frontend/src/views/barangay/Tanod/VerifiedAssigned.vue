<template>
  <div class="container-fluid py-4 text-light" style="min-height: 100vh; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">

    <!-- Crime Reports Card Section -->
    <div class="container bg-transparent text-light card shadow-lg">
      <div class="card-body">
        <!-- Responsive Cards for Assignments -->
        <div v-if="VerifiedReports.length" class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          <div
            v-for="(a, index) in VerifiedReports"
            :key="index"
            class="col"
            style="cursor: pointer;"
          >
            <div class="card p-3 bg-transparent border border-1 text-light h-100">
              <div class="card-body">
                <h5 class="card-title">Crime ID: {{ a.assignedCrimeId }}</h5>
                <p class="card-text">Reported By: {{ a.anonyname }}</p>
                <p class="card-text">
                    <label>Description: </label>
                    <span class="p-4 d-block" style="max-height: 75px; overflow-y: scroll;">
                      {{ a.description }}
                    </span>
                </p>
                <p class="card-text">Assigned At: {{ a.assignedAt }}</p>
                <button @click="viewMedia(a.mediaLink)" class="btn btn-info">View Media</button>
                <p class="card-text">
                  <span
                    :class="{
                      'badge bg-success': a.status === 'verified',
                      'badge bg-warning': a.status === 'unverified',
                      'badge bg-info': a.status === 'in-progress',
                    }"
                  >
                    {{ a.status }}
                  </span>
                </p>
                <button
                  class="btn btn-outline-info text-light fw-light"
                  :disabled="a.status === 'verified'"
                  @click.stop="toggleVerification(index)"
                >
                  Mark as {{ a.status === 'verified' ? 'unverified' : 'verified' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- No Data Message -->
        <div v-if="!VerifiedReports.length" class="text-center text-danger">
          No assignments found
        </div>

        <!-- Media Modal -->
        <div v-if="currentMedia" class="media-modal" @click="handleOutsideClick($event)">
          <div class="modal-dialog modal-dialog-centered" role="document" @click.stop>
            <div class="modal-content bg-dark text-white p-4" ref="mediaContainer">
              <div class="modal-header">
                <h5 class="modal-title">View Media</h5>
                <button type="button" class="btn-close text-white" @click="closeMedia"></button>
              </div>
              <div class="modal-body">
                <div class="row">
                  <!-- Loop through the media URLs and display each media -->
                  <div v-for="(url, index) in currentMedia.urls" :key="index" class="col">
                    <div v-if="currentMedia.types[index] === 'image'">
                      <img :src="url" alt="Media Image" class="img-fluid small-img rounded-3" />
                    </div>
                    <div v-if="currentMedia.types[index] === 'video'">
                      <video controls class="w-100 small-img rounded-3">
                        <source :src="url" type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    </div>
                    <div v-if="currentMedia.types[index] === 'unknown'" class="text-danger">
                      Unsupported media type.
                    </div>
                  </div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-danger" @click="closeMedia">Close</button>
              </div>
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
.small-img{
  height: 300px;
  width: 250px;
  background-image: no-repeat;
  object-fit: cover;
}
/* Add padding for card body */
.card-body {
  padding: 1rem;
}

/* Ensure buttons are styled properly */
button.btn-outline-info {
  width: 100%;
  margin-top: 1rem;
}

.table-responsive {
  display: none;
}

@media (min-width: 768px) {
  .table-responsive {
    display: block;
  }
}

</style>

<script>
import { useRoute } from 'vue-router';
import axios from 'axios';

export default {
  name: 'TanodInterface',
  data() {
    return {
      activeTab: null,
      username: '',
      assignments: [],
      searchTerm: '', // Search term bound to input
      filteredAssignments: [], // Filtered list of assignments based on search
      userIdentity: '',
      currentMedia: null, // The current media to display
    };
  },
  async created() {
    const route = useRoute();
    this.username = route.query.user || '';
    this.userIdentity = route.query.userIdentity || '';

    // Fetch the user identity from the server if not passed in query
    if (!this.userIdentity) {
      await this.fetchUserIdentity();
    }
    this.fetchAssignments(); // Fetch the assignments after setting identity
  },
   computed: {
    // Filter Verified reports
    VerifiedReports() {
      return this.assignments.filter((assignments) => assignments.status === "verified");
    },
  },
  methods: {
    toggleTab(tab) {
      // If the same tab is clicked again, reset to null
      this.activeTab = this.activeTab === tab ? null : tab;
    },
    // Function to view media (images and videos)
    viewMedia(mediaLink) {
      // Split the mediaLink string by commas to get multiple URLs
      const mediaUrls = mediaLink.split(',');  // Creates an array of URLs
      console.log("Media URLs:", mediaUrls); // Log the array of media URLs

      // Function to determine media type based on URL
      const getMediaType = async (url) => {
        try {
          // Perform a HEAD request to fetch headers and check Content-Type
          const response = await axios.head(url); // This is a HEAD request to get only the headers
          const contentType = response.headers['content-type'].toLowerCase();

          console.log('Content-Type:', contentType);  // Log the content type for debugging

          // Determine media type based on Content-Type header
          if (contentType.includes('video')) {
            return 'video';  // It's a video if the content type includes 'video'
          } else if (contentType.includes('image')) {
            return 'image';  // It's an image if the content type includes 'image'
          } else {
            return 'unknown';  // If it doesn't match known types
          }
        } catch (error) {
          console.error('Error fetching media type:', error);
          return 'unknown';  // Return 'unknown' in case of an error
        }
      };

    // Map each URL to its media type using async calls
    const mediaTypes = Promise.all(
      mediaUrls.map(async (url) => {
        const type = await getMediaType(url);  // Get the type for each URL
        return type;
      })
    );

    // Once mediaTypes are resolved, set the current media
    mediaTypes.then((types) => {
      console.log("Detected Media Types:", types); // Log detected media types
      this.currentMedia = {
        urls: mediaUrls,   // Array of media URLs
        types: types,      // Array of media types (either 'image' or 'video')
      };
    });
  },

    handleOutsideClick(event) {
      // Close media modal if click is outside the modal
      if (!this.$refs.mediaContainer.contains(event.target)) {
        this.closeMedia();
      }
    },

    closeMedia() {
      this.currentMedia = null; // Close the media viewer
    },

    getApiBase() {
      const isNgrok = location.hostname.includes('ngrok');
      return isNgrok ? `http://${location.hostname}` : 'http://localhost:3000';
    },

    async fetchUserIdentity() {
      try {
        const response = await axios.get('http://localhost:3000/get-identity-session', { withCredentials: true });
        this.userIdentity = response.data.userIdentity || '';
        if (this.userIdentity) {
          this.fetchAssignments();
        }
      } catch (error) {
        console.error('Error fetching user identity:', error);
      }
    },

    async fetchAssignments() {
      try {
        const apiBase = this.getApiBase();
        const userIdentity = this.userIdentity;
        const res = await fetch(`${apiBase}/blockchain/reports?userIdentity=${userIdentity}`);
        const data = await res.json();
        console.log('Fetched assignments:', data);

        // Filter assignments based on assignedTo matching the username
        this.assignments = data.filter(item => item.assignedTo === this.username).map(item => ({
          ...item,
          status: item.status || 'unverified', // Default status to 'unverified' if not present
        }));

        // Set the filtered assignments to the full list initially
        this.filteredAssignments = [...this.assignments];
      } catch (err) {
        console.error('Failed to fetch assignments:', err);
      }
    },

    filterAssignments() {
      const searchTermLower = this.searchTerm.trim().toLowerCase();

      // If search term is empty, show all assignments
      if (!searchTermLower) {
        this.filteredAssignments = [...this.assignments];
        return;
      }

      // Filter the assignments based on exact crime_id match (case-insensitive)
      this.filteredAssignments = this.assignments.filter(assignment =>
        assignment.assignedCrimeId.toString().toLowerCase().includes(searchTermLower)
      );
    },
  },
};
</script>

