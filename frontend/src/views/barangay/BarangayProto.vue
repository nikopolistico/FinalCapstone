<template>
  <div class="container-fluid d-flex">
    <!-- Sidebar -->
    <aside id="sidebar" class="bg-dark text-light p-3 d-flex flex-column" style="width: 250px; height: 100vh;">
      <h1 class="text-center text-primary mb-4 fs-6"><i class="bi bi-shield-plus me-3"></i>{{ userIdentity }} Dashboard</h1>
      <nav class="flex-grow-1">
        <ul class="list-unstyled">
          <li>
            <button @click="selectPage('dashboard')"
              class="d-flex align-items-center p-2 text-light rounded mb-2"
              :class="{ 'bg-primary': activePage === 'dashboard', 'text-white': activePage === 'dashboard' }"
            >
              <i class="bi bi-house-door-fill me-3"></i> Dashboard
            </button>
          </li>
          <li>
            <button @click="selectPage('verified')"
              class="d-flex align-items-center p-2 text-light rounded mb-2"
              :class="{ 'bg-primary': activePage === 'verified', 'text-white': activePage === 'verified' }"
            >
              <i class="bi bi-check-circle-fill me-3"></i> Verified
            </button>
          </li>
              <li>
            <button @click="selectPage('unverified')"
              class="d-flex align-items-center p-2 text-light rounded mb-2"
              :class="{ 'bg-primary': activePage === 'unverified', 'text-white': activePage === 'unverified' }"
            >
              <i class="bi bi-x-octagon-fill me-3"></i> Unverified
            </button>
          </li>
          <li>
            <button @click="selectPage('assign')"
              class="d-flex align-items-center p-2 text-light rounded mb-2"
              :class="{ 'bg-primary': activePage === 'assign', 'text-white': activePage === 'assign' }"
            >
              <i class="bi bi-person-check-fill me-3"></i> Assigning Tanod
            </button>
          </li>
          <li>
            <button @click="selectPage('tanodregistration')"
              class="d-flex align-items-center p-2 text-light rounded mb-2"
              :class="{ 'bg-primary': activePage === 'tanodregistration', 'text-white': activePage === 'tanodregistration' }"
            >
              <i class="bi bi-person-add me-3"></i> Tanod Registration
            </button>
          </li>
          <li class="mt-4 p-4">
              <div class="d-flex justify-content-center align-items-center flex-grow-1">
                <img :src="avatar" alt="Rounded circle image" class="img-thumbnail rounded-circle" height="200" width="150"/>
            </div>
          </li>
        </ul>
      </nav>

      <!-- Logout Link at the Bottom -->
      <div class="mt-auto">
        <button
          class="d-flex align-items-center p-2 text-light rounded"
          :class="{ 'bg-primary': activePage === 'logout', 'text-white': activePage === 'logout' }"
          @click="logout"
        >
          <i class="bi bi-box-arrow-right me-3"></i> Logout
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content flex-grow-1 p-4" style="margin-left: 250px;">
      <!-- Dynamically Render the Selected Page -->
      <component :is="currentView" />
    </main>
  </div>
</template>

<style scoped>
/* Optional: Add custom styling for the sidebar and layout here */
#sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  transition: all 0.3s ease;
}

.bi{
  background-color: transparent;
}

button {
  width: 100%;
  padding: 10px;
  background-color: transparent;
  border: 1px solid transparent;
  color: #fff;
  text-align: left;
  font-size: 16px;
  border-radius: 5px;
  cursor: pointer;
}

button:hover {
  background-color: #1193d4;
}

.main-content {
  padding: 20px;
  margin-left: 250px;
}
</style>


<script>

import avatar from '@/assets/brgycaptain.png';
import axios from 'axios';
import DashboardaView from '@/components/barangay/DashboardaView.vue';
import Assigning from '@/components/barangay/AssigningTanod.vue';
import TanodRegistration from '@/components/barangay/TanodRegistration.vue';
import VerifiedReports from '@/components/barangay/VerifiedReports.vue';
import UnverifiedReports from '@/components/barangay/UnverifiedReports.vue';

export default {
  components: {
    DashboardaView,
    Assigning,
    TanodRegistration,
    VerifiedReports,
    UnverifiedReports
  },
  data() {
    return {
      avatar,
      activePage: 'dashboard', // Default to 'dashboard' page
      userIdentity: '', // Placeholder for user identity
    };
  },
  created() {
    this.fetchUserIdentity(); // Fetch user identity for API calls
  },
  computed: {
    // Dynamically determine which component to render based on activePage
    currentView() {
      switch (this.activePage) {
        case 'assign':
          return 'Assigning';
        case 'verified':
          return 'VerifiedReports';
        case 'unverified':
          return 'UnverifiedReports';
        case 'tanodregistration':
          return 'TanodRegistration';
        case 'dashboard':
          return 'DashboardaView';
        default:
          return null;
      }
    }
  },
  methods: {
    selectPage(page) {
      this.activePage = page;
    },

    // Fetch user identity from the backend
    async fetchUserIdentity() {
      try {
        const response = await axios.get('http://localhost:3000/get-identity-session', {
          withCredentials: true,
        });

        if (response.status === 200) {
          this.userIdentity = response.data.userIdentity;
          if (this.userIdentity === 'org1-admin') {
            this.userIdentity = 'Mahay';
          } else if (this.userIdentity === 'org2-admin') {
            this.userIdentity = 'Buenavista';
          }

          console.log("User Identity:", this.userIdentity);
        } else {
          console.error("Failed to retrieve user identity:", response.data.message);
        }
      } catch (error) {
        console.error("Error fetching user identity:", error);
      }
    },
    logout() {

      try {
        axios.post('http://localhost:3000/logout', {}, { withCredentials: true })
          .then(response => {
            if (response.status === 200) {
              console.log("Logout successful:", response.data.message);
              // Redirect to login page or homepage after logout
              this.$router.push('/login-admin'); // Redirect to login page
            } else {
              console.error("Logout failed:", response.data.message);
            }
          })
          .catch(error => {
            console.error("Error during logout request:", error);
          });
      }
      catch (error) {
        console.error("Error during logout:", error);
      }
    }
  }
};
</script>
