<template>
  <div class="container-fluid bg-dark text-light min-vh-100 d-flex justify-content-center align-items-center">
    <!-- Main Login Container with smaller size -->
    <div class="container mt-5" style="max-width: 500px;">
      <div class="card bg-transparent text-light p-4 shadow rounded">
        <h2 class="text-center mb-4">Login</h2>

        <div class="form-group mb-3">
          <label for="identity" class="form-label">Select Your Location: </label>
          <select v-model="userIdentity" class="form-select" id="identity">
            <option value="" disabled selected>Select your location</option>
            <option value="org1-admin">Brgy. Mahay</option>
            <option value="org2-admin">Brgy. Buenavista</option>
          </select>
        </div>

        <div v-if="userIdentity" class="form-group mb-3 rounded">
          <p class="text-center p-2"><span class="text-light"><i class="bi bi-geo"></i>You Selected: {{ userIdentity }}</span></p>
        </div>

        <div v-else>
          <p class="text-center">Please select your location from the dropdown.</p>
        </div>

        <div class="form">
          <!-- Username Field with Icon -->
          <div class="mb-3 position-relative">
            <label for="username" class="form-label">Username</label>
            <div class="input-group">
              <span class="input-group-text">
                <i class="bi bi-person-fill"></i> <!-- Bootstrap Icon for Username -->
              </span>
              <input v-model="username" id="username" placeholder="Enter your username" maxlength="20" class="form-control" />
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
                :type="passwordVisible ? 'text' : 'password'"
                id="password"
                placeholder="Enter your password"
                class="form-control"
              />
              <span class="input-group-text" @click="togglePasswordVisibility" style="cursor: pointer;">
                <i :class="passwordVisible ? 'bi bi-eye-slash' : 'bi bi-eye'"></i> <!-- Toggle Eye Icon -->
              </span>
            </div>
          </div>

          <!-- Login Button -->
          <button @click="login" class="btn btn-primary w-100 mb-3">Login</button>

          <!-- Error or Success Message -->
          <p :class="statusColor" class="message text-center" v-if="connectionStatus">{{ connectionStatus }}</p>
        </div>
        
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      userIdentity: "", // To store the selected identity
      username: '',
      password: '',
      passwordVisible: false, // Flag to control password visibility
      connectionStatus: '',
      statusColor: 'text-danger' // Default to red for errors
    };
  },
  methods: {
    // Function to sanitize input (remove unwanted characters, and malicious script tags)
    sanitizeInput(input) {
      // Remove any script tags and special characters
      return input.replace(/<[^>]+>/g, '').replace(/[^a-zA-Z0-9_ ]/g, '').trim();
    },

    async login() {
      // Clear previous connection status message
      this.connectionStatus = '';

      // Sanitize inputs before sending them to the server
      const sanitizedUsername = this.sanitizeInput(this.username);
      const sanitizedPassword = this.sanitizeInput(this.password);

      try {
        // Send sanitized inputs to the server
        const res = await fetch('http://localhost:3000/login-barangay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: sanitizedUsername, password: sanitizedPassword, userIdentity: this.userIdentity }),
        });

         const data = await res.json();

        if (data.message === 'Login successful') {
        this.message = '';
        // Redirect to ReportsList with sanitized username and userIdentity as query parameters
        this.$router.push({
          name: 'reports-list',
          query: { userIdentity: this.userIdentity }
        });
      } else {
        this.message = data.error || 'Login failed';
      }

      } catch (error) {
        this.connectionStatus = `❌ Error: ${error.message}`;
        this.statusColor = 'text-danger'; // Red color for error
      }
    },

    togglePasswordVisibility() {
      // Toggle the visibility of the password
      this.passwordVisible = !this.passwordVisible;
    }
  }
};
</script>

<style scoped>
/* Optional: Styling to adjust the look of the message status */
.text-success {
  color: green;
}

.text-danger {
  color: red;
}
</style>
