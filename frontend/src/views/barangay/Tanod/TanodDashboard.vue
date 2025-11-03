<template>
  <div class="container mx-auto p-4 bg-transparent text-white rounded shadow">
    <h1 class="text-2xl text-primary font-bold"><i class="bi bi-shield-plus me-3"></i>BlockWatch</h1>
     <!-- Navbar Section -->
   <div class="d-flex justify-content-center align-items-center mb-4">
      <div class="d-flex align-items-center">
        <!-- Avatar for Logout -->
        <div class="dropdown">
          <img
            src="@/assets/brgy.png"
            alt="Avatar"
            class="rounded-circle border border-2 border-primary p-2"
            width="50"
            height="50"
            id="avatarImage"
            @click="toggleMenu"
            aria-expanded="false"
          />
          <!-- Side Menu for Logout and Profile -->
          <div v-show="menuVisible" class="dropdown-menu bg-transparent" id="sideMenu" aria-labelledby="avatarImage">
             <button class="dropdown-item text-white bg-transparent" @click="profile">
              <i class="bi bi-person-circle me-2 text-info" @click="profile"></i> Profile
            </button>
            <button class="dropdown-item text-white bg-transparent" @click="logout">
              <i class="bi bi-box-arrow-right me-2 text-info"></i> Logout
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="border border-light mt-4 mb-4"></div>
    <nav class="nav nav-tabs" id="nav-tab" role="tablist">
      <a class="nav-link active" id="nav-assigned-tab" data-bs-toggle="tab" href="#nav-assigned" role="tab" aria-controls="nav-assigned" aria-selected="true">Verified Reports</a>
      <a class="nav-link" id="nav-unverified-tab" data-bs-toggle="tab" href="#nav-unverified" role="tab" aria-controls="nav-unverified" aria-selected="false">Unverified Reports</a>
    </nav>


    <div class="tab-content" id="nav-tabContent">
      <div class="tab-pane fade show active" id="nav-assigned" role="tabpanel" aria-labelledby="nav-assigned-tab">
        <VerifiedAssigned />
      </div>
      <div class="tab-pane fade" id="nav-unverified" role="tabpanel" aria-labelledby="nav-unverified-tab">
        <UnverifiedAssigned />
      </div>
    </div>
  </div>
</template>
<style scoped>
/* Optional styling for dropdown menu to make it appear on the side */
#sideMenu {
  display: flex; /* Hidden initially */
  position: absolute;
  top: 5px; /* Adjust based on your avatar's position */
  left: 70px; /* Adjust to the side of the avatar */
  z-index: 1000; /* Ensure the menu is above other elements */
}

.bi {
  background-color: transparent;
}
</style>
<script>
import VerifiedAssigned from '@/views/barangay/Tanod/VerifiedAssigned.vue'
import UnverifiedAssigned from '@/views/barangay/Tanod/UnverifiedAssigned.vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
export default {
  name: "TanodDashboard",
  components: {
    VerifiedAssigned,
    UnverifiedAssigned,
  },
  data() {
    return {
      userIdentity: '',
      username: '',
      menuVisible: false,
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
  },
  methods: {
  toggleMenu() {
    this.menuVisible = !this.menuVisible;
    const sideMenu = document.getElementById('sideMenu');
    if (this.menuVisible) {
      sideMenu.style.display = 'flex';  // Show the menu
    } else {
      sideMenu.style.display = 'none';   // Hide the menu
    }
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

   async logout() {
      try {
        const res = await fetch('http://localhost:3000/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        const data = await res.json();

        if (data.message === 'Logout successful') {
          this.$router.push({ name: 'tanod-login' });
        } else {
          console.error('Logout failed:', data.error);
        }
      } catch (error) {
        console.error('Error during logout:', error);
      }
    },
  },
  computed: {
  },
  mounted() {},
};
</script>
