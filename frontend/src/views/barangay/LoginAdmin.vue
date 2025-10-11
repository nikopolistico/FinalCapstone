<template>
  <!-- Top Header -->
  <header class="bg-dark text-light py-3">
    <div class="container d-flex justify-content-between align-items-center">
      <h1 class="text-primary fw-bold mb-0">
        <i class="bi bi-shield-plus me-3"></i>BlockWatch
      </h1>
    </div>
  </header>

  <!-- Main Content Container -->
  <div class="container-fluid bg-dark text-white mt-4 d-flex justify-content-center align-items-center">
    <div class="container bg-transparent text-white p-4 rounded shadow-lg mb-5" style="max-width: 400px;">
      <!-- Welcome Message -->
      <h3 class="text-center mb-4"> Barangay Login </h3>

      <div class="form">
        <!-- Username Field with Icon -->
        <div class="mb-3 position-relative">
          <label for="username" class="form-label">Username</label>
          <div class="input-group">
            <span class="input-group-text">
              <i class="bi bi-person-fill"></i> <!-- Bootstrap Icon for Username -->
            </span>
            <input
              v-model="username"
              id="username"
              placeholder="Enter your username"
              maxlength="20"
              class="form-control"
            />
          </div>
        </div>

        <!-- Password Field with Show/Hide Toggle Icon -->
        <div class="mb-3 position-relative">
          <label for="password" class="form-label">Password</label>
          <div class="input-group">
            <span class="input-group-text">
              <i class="bi bi-lock-fill"></i> <!-- Bootstrap Icon for Password -->
            </span>
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              id="password"
              placeholder="Enter your password"
              class="form-control"
            />
            <span class="input-group-text" @click="togglePassword" style="cursor: pointer;">
              <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'"></i> <!-- Toggle Eye Icon -->
            </span>
          </div>
        </div>

        <!-- Location Selection -->
        <div class="form-group mb-3">
          <label for="identity" class="form-label">Your Barangay: </label>
          <select v-model="userIdentity" class="form-select text-white bg-dark" id="identity">
            <option value="" disabled selected>Select your location</option>
            <option value="org1-admin">Brgy. Mahay</option>
            <option value="org2-admin">Brgy. Buenavista</option>
          </select>
        </div>

        <!-- Display selected identity -->
        <div v-if="userIdentity" class="form-group mb-3 rounded">
          <p class="text-center">{{ userIdentity === 'org1-admin' ? 'Brgy. Mahay' : 'Brgy. Buenavista' }}</p>
        </div>

        <!-- Message if no location is selected -->
        <div v-else>
          <p class="text-center">Please select your location.</p>
        </div>

        <!-- Connect Button -->
        <button @click="login" :disabled="!username || !password || !userIdentity" class="btn btn-primary w-100">Login</button>

        <!-- Status Message -->
        <p v-if="connectionStatus" :style="{ color: statusColor }" class="text-center mt-3 text-white">{{ connectionStatus }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bi {
  background-color: transparent;
}
header {
  position: sticky;
  top: 0;
  z-index: 1000;
}
</style>


<script>
export default {
  data() {
    return {
      username: "", // To store the username
      password: "", // To store the password
      userIdentity: "", // To store the selected identity
      connectionStatus: "", // To store connection status message
      statusColor: "black", // Status message color
      showPassword: false, // To toggle password visibility
    };
  },
  methods: {
    // Handle the login request to the backend
    async login() {
      if (!this.username || !this.password || !this.userIdentity) {
        this.connectionStatus = "❌ All fields are required.";
        this.statusColor = "red";
        return;
      }

      try {
        this.connectionStatus = "Logging in...";
        this.statusColor = "black";

        // Send login request to the server
        const response = await fetch("http://localhost:3000/login-barangay", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: this.username,
            password: this.password,
            userIdentity: this.userIdentity,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          this.connectionStatus = `✅ ${data.message}`;
          this.statusColor = "green";

          // Redirect to the report page
          this.$router.push({ path: "/reports-list", query: { userIdentity: this.userIdentity } });
        } else {
          const errorData = await response.json();
          this.connectionStatus = `❌ Error: ${errorData.error}`;
          this.statusColor = "red";
        }
      } catch (error) {
        console.error(error);
        this.connectionStatus = `❌ unverified user`;
        this.statusColor = "red";
      }
    },

    // Toggle password visibility
    togglePassword() {
      this.showPassword = !this.showPassword;
    },
  },
};
</script>
