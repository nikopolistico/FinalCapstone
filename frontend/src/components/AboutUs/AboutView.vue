<template>
  <div>
    <!-- About Us Overlay -->
    <div class="overlay-container container rounded" >
      <!-- About Us Section -->
      <section class="about-us-section mb-5 text-light">
        <i class="bi bi-info-circle position-absolute fs-5 text-info"></i>
        <h1 class="text-center mb-3">About Us</h1>
        <p class="lead text-center">
          We are a group of passionate researchers working on a capstone project that aims to innovate and provide solutions
          to real-world challenges. Our team consists of dedicated individuals from various fields, collaborating to bring our vision to life.
        </p>
      </section>

      <div class="border border-info mb-5"></div>

      <!-- Researchers Section -->
      <section class="researchers-section mb-5">
        <div class="row justify-content-center">
          <div class="col-md-4 text-center">
            <img src="/src/assets/niko.jpg" alt="Researcher 1" class="img-fluid rounded-circle mb-3" style="width: 150px; height: 150px; object-fit: cover;" />
            <p class="text-info text-bold">Researcher 1: Lead Developer</p>
            <p class="text-light text-justify">Niko Polistico is the lead developer of this project, specializing in blockchain technology and decentralized applications. With a strong background in computer science, Niko brings innovative solutions to the team.</p>
          </div>
          <div class="col-md-4 text-center">
            <img src="/src/assets/austin.png" alt="Researcher 2" class="img-fluid rounded-circle mb-3" style="width: 150px; height: 150px; object-fit: cover;" />
            <p class="text-info text-bold">Researcher 2: Solution Developer</p>
            <p class="text-light text-justify">Austin Reyes is the solution developer, focusing on creating user-friendly interfaces and ensuring seamless user experiences. Austin's expertise in UI/UX design is crucial to the project's success.</p>
          </div>
        </div>
      </section>

      <div class="border border-info m-5"></div>

      <!-- Objectives Section -->
      <section class="objectives-section mb-5">
        <i class="bi bi-bullseye position-absolute fs-5 text-info"></i>
        <h2 class="text-center mb-4 text-light">Objectives of the System</h2>
        <ul class="list-group list-group-numbered bg-transparent">
          <li class="list-group-item border-0">To provide a user-friendly platform for efficient task management.</li>
          <li class="list-group-item border-0">Implement a decentralized system for anonymous submission of crime reports to the barangay.</li>
          <li class="list-group-item border-0">Ensure data immutability and integrity by storing a copy of data in the blockchain, reducing risks of false reports and tampering.</li>
          <li class="list-group-item border-0">Assess the feasibility of blockchain in crime reporting by conducting a test in chosen barangays.</li>
        </ul>
      </section>
      <button @click="closeOverlay" class="btn btn-outline-info"><i class="bi bi-x-octagon bg-transparent me-3"></i> Close</button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AboutUs',
  data() {
    return {};
  },
  methods: {
    closeOverlay() {
      // Emit an event to close the About Us overlay when the button is clicked
      this.$emit('close-guide');
    }
  }
}
</script>

<style scoped>
/* Overlay container styling */
.overlay-container {
  position: fixed;
  z-index: 1050; /* Ensure it's on top of the background overlay */
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  height: 80%; /* Adjust height to fit content */
}

/* Adjusting the close behavior */
.overlay-container .close-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
}

/* List item styles */
.list-group-item {
  background-color: transparent !important; /* Remove background color */
  color: #ffffff; /* Set text color to white */
  text-align: center;
}

.text-justify {
  text-align: justify;
}
</style>
