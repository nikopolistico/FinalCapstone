<template>
  <div class="container bg-dark text-light p-4 rounded">
    <!-- Nav Links for Tabs -->
    <div class="nav nav-tabs" role="tablist">
      <a
        class="nav-item nav-link"
        :class="{ active: activeTab === 'registerTanod' }"
        @click="activeTab = 'registerTanod'"
        href="javascript:void(0)"
        >Register Tanod</a
      >
      <a
        class="nav-item nav-link"
        :class="{ active: activeTab === 'tanodsList' }"
        @click="activeTab = 'tanodsList'"
        href="javascript:void(0)"
        >List of Registered Tanods</a
      >
    </div>

    <!-- Register Tanod Tab Content -->
    <div v-if="activeTab === 'registerTanod'" class="tab-content mt-4">
      <!-- Register Tanod Form -->
      <div class="card bg-transparent text-light rounded-3 shadow-lg p-3 mb-5">
        <div class="card-header bg-dark">
          <h2>👮 Register New Tanod</h2>
        </div>
        <div class="card-body">
          <!-- Personal Information Section -->
          <div class="row">
            <h4>Personal Information</h4>
            <div class="form-group col-6">
              <label for="firstName" class="form-label">First Name</label>
              <input
                v-model="firstName"
                id="firstName"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter First Name"
              />
            </div>

            <div class="form-group col-6">
              <label for="lastName" class="form-label">Last Name</label>
              <input
                v-model="lastName"
                id="lastName"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter Last Name"
              />
            </div>

            <div class="form-group col-6">
              <label for="address" class="form-label">Address</label>
              <input
                v-model="address"
                id="address"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter Address"
              />
            </div>

            <div class="form-group col-6">
              <label for="contactNumber" class="form-label">Contact Number</label>
              <input
                v-model="contactNumber"
                id="contactNumber"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter Contact Number"
              />
            </div>
          </div>

          <!-- Employment Details Section -->
          <div class="row">
            <h4 class="mt-4">Employment Details</h4>
            <div class="form-group col-6">
              <label for="startDate" class="form-label">Start Date</label>
              <input
                v-model="startDate"
                id="startDate"
                type="date"
                class="form-control rounded-3"
              />
            </div>

            <div class="form-group col-6">
              <label for="emergencyContact" class="form-label">Emergency Contact</label>
              <input
                v-model="emergencyContact"
                id="emergencyContact"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter Emergency Contact"
              />
            </div>
          </div>

          <!-- Login Information Section -->
          <div class="justify-content-center">
            <h4 class="mt-4">Login Information</h4>
            <div class="form-group col-6">
              <label for="username" class="form-label">Username</label>
              <input
                v-model="username"
                id="username"
                type="text"
                class="form-control rounded-3"
                placeholder="Enter Username"
              />
            </div>

            <div class="form-group col-6 position-relative">
              <label for="password" class="form-label">Password</label>
              <div class="input-group">
                <input
                  v-model="password"
                  id="password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-control"
                  placeholder="Enter Password"
                />
                <span
                  class="input-group-text"
                  @click="togglePasswordVisibility"
                  style="cursor: pointer"
                >
                  <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
                </span>
              </div>
            </div>

            <div class="mt-3 col-6">
              <button @click="register" class="btn btn-primary w-100 rounded-3">
                Register
              </button>
            </div>

            <!-- Display registration message -->
            <p class="mt-3 text-center text-success" v-if="message">{{ message }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- List of Registered Tanods Tab Content -->
    <div v-if="activeTab === 'tanodsList'" class="tab-content mt-4">
      <div class="col-md-12">
        <div class="card bg-transparent text-light border-0 rounded-1 shadow-lg">
          <div class="card-header bg-dark">
            <h2>List of Registered Tanods</h2>
            <p class="text-success text-end position-absolute top-0 end-0 m-3">.</p>
          </div>
          <div class="card-body">
            <!-- Table to display registered tanods -->
            <table class="table table-bordered table-dark text-light">
              <thead class="bg-dark">
                <tr>
                  <th>Tanod ID</th>
                  <th>Name</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <!-- Loop through the tanods array and display each tanod -->
                <tr v-for="(tanod, index) in tanods" :key="index">
                  <td>{{ tanod.id }}</td>
                  <td>{{ tanod.username }}</td>
                  <td>
                    <button
                      class="btn btn-danger btn-sm"
                      @click="confirmDelete(tanod.id)"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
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
import axios from 'axios';

export default {
  name: 'TanodRegister',
  data() {
    return {
      activeTab: 'registerTanod', // Default active tab
      username: '',
      password: '',
      firstName: '',
      lastName: '',
      address: '',
      contactNumber: '',
      startDate: '',
      emergencyContact: '',
      showPassword: false, // Controls password visibility
      message: '',
      tanods: [],  // Array to hold the fetched tanods
      userIdentity: '' // Placeholder for user identity
    };
  },
  created() {
    this.fetchUserIdentity();
  },
  methods: {
    // Method to toggle the visibility of the password
    togglePasswordVisibility() {
      this.showPassword = !this.showPassword;
    },
    // Method to register a new tanod
    async fetchUserIdentity() {
      try {
        const response = await axios.get('http://localhost:3000/get-identity-session', {
          withCredentials: true,
        });

        if (response.status === 200) {
          this.userIdentity = response.data.userIdentity;
          this.fetchTanods(); // Fetch tanods after user identity is retrieved
        } else {
          console.error("Failed to retrieve user identity:", response.data.message);
        }
      } catch (error) {
        console.error("Error fetching user identity:", error);
      }
    },
    async register() {
      if (!this.username || !this.password || !this.firstName || !this.lastName || !this.address || !this.contactNumber || !this.startDate || !this.emergencyContact) {
        this.message = 'All fields are required';
        return;
      }

      try {
        const res = await fetch('http://localhost:3000/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: this.username,
            password: this.password,
            firstName: this.firstName,
            lastName: this.lastName,
            address: this.address,
            contactNumber: this.contactNumber,
            startDate: this.startDate,
            emergencyContact: this.emergencyContact,
            userIdentity: this.userIdentity
          })
        });

        const data = await res.json();
        this.message = data.message || data.error;

        if (data.message) {
          this.username = '';
          this.password = '';
          this.firstName = '';
          this.lastName = '';
          this.address = '';
          this.contactNumber = '';
          this.startDate = '';
          this.emergencyContact = '';
          this.fetchTanods();  // Refresh the tanods list after registration
        }
      } catch (err) {
        console.error(err);
        this.message = 'Server error';
      }
    },
      // Method to confirm the deletion of a tanod
    confirmDelete(tanodId) {
      const confirmed = confirm('Are you sure you want to delete this tanod?');
      if (confirmed) {
        this.deleteTanod(tanodId);
      }
    },

     async deleteTanod(tanodId) {
      try {
        const res = await fetch(`http://localhost:3000/tanods/${tanodId}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        });

        const data = await res.json();
        if (data.message) {
          alert('Tanod deleted successfully');
          this.fetchTanods(); // Refresh the tanod list after deletion
        } else {
          alert('Failed to delete tanod');
        }
      } catch (err) {
        console.error('Error deleting tanod:', err);
        alert('Server error');
      }
    },
    // Method to fetch and display tanods based on userIdentity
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
    }
  },

  // Fetch tanods when the component is mounted
  mounted() {
    this.fetchTanods();
  }
};
</script>
