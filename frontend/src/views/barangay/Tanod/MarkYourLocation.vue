<template>
  <div class="container bg-dark d-flex flex-column" style="height: 100vh;">
    <!-- Track user location button at the top -->
    <div class="text-start p-3 mt-auto">
      <button @click="trackUserLocation" class="btn btn-outline-primary">
        <i class="bi bi-pin-map"></i>Track Me
      </button>
    </div>

    <!-- Map container -->
    <div id="map" class="flex-grow-1 mb-3"></div>

    <!-- Button to trigger location tracking, positioned at the bottom-right -->
    <div class="d-flex justify-content-end position-absolute top-0 end-0 p-3">
      <button @click="startRecording" class="btn btn-outline-danger start-recording-btn" v-if="!isRecording">
        <i class="bi bi-vinyl me-3"></i>Start Recording
      </button>
      <button @click="stopRecording" class="btn btn-outline-danger start-recording-btn" v-if="isRecording">
        <i class="bi bi-vinyl me-3"></i>Stop Recording
      </button>
    </div>
    <!-- Video Playback -->
      <div class="d-flex justify-content-center position-absolute"
      style="width: 60%; height: auto; top: 50%; left: 50%; transform: translate(-50%, -50%);"
      v-if="videoURL">
        <video v-if="videoURL" controls :src="videoURL" width="400"></video>
      </div>

  </div>
</template>

<style scoped>
#map {
  padding: 10px;
  width: 100%; /* Full width of the container */
  height: 600px; /* Set height */
  display: block; /* Ensure the map is treated as a block element */
  margin: 0 auto; /* Center map horizontally */
  border-radius: 8px; /* Optional: adds rounded corners to the map */
}

</style>

<script>
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export default {
  data() {
    return {
      userIdentity: null, // Store the user's location identity (address)
      connectionStatus: '', // Store the status message
      statusColor: '', // Store the status color (e.g., green, red)
      isLoading: true, // To manage loading state
      map: null, // Store the map instance
      marker: null, // Store the marker instance
      watchId: null, // Store watch position ID for cleanup
      isRecording: false, // Track if recording is in progress
      videoURL: null, // Store the video URL once recording is complete
      mediaRecorder: null, // MediaRecorder instance
      recordedChunks: [], // Store the recorded video chunks
    };
  },
  mounted() {
    var myAPIKey = "40ab30f288d142e9bc097f4b490d76f9";
    // Initialize the map
    this.map = new maplibregl.Map({
      container: 'map',
      style: 'https://maps.geoapify.com/v1/styles/dark-matter-purple-roads/style.json?apiKey=' + myAPIKey,
      center: [0, 0], // Default center
      zoom: 1, // Default zoom level
    });

    this.map.addControl(new maplibregl.NavigationControl());
  },

  methods: {
    trackUserLocation() {
      if (navigator.geolocation) {
        // Watch position continuously
        this.watchId = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            console.log(`Latitude: ${latitude}, Longitude: ${longitude}`);

            // Reverse geocode the coordinates to get address
            this.reverseGeocode(latitude, longitude);

            // Update the map with the new position
            this.updateMapPosition(latitude, longitude);
          },
          (error) => {
            console.error("Error getting location: ", error);
            this.connectionStatus = `❌ Error: ${error.message}`;
            this.statusColor = "red";
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0,
          }
        );
      } else {
        this.connectionStatus = "❌ Geolocation is not supported by this browser.";
        this.statusColor = "red";
      }
    },

    reverseGeocode(latitude, longitude) {
      const apiKey = "40ab30f288d142e9bc097f4b490d76f9";
      const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${latitude}&lon=${longitude}&apiKey=${apiKey}`;

      fetch(url)
        .then((response) => response.json())
        .then((data) => {
          if (data.features && data.features.length > 0) {
            const displayName = data.features[0].properties.formatted;

            if (displayName.includes("Mahay")) {
              this.userIdentity = "Mahay";
              this.connectionStatus = "Identity: Brgy. Mahay";
              this.statusColor = "green";
            } else if (displayName.includes("Buenavista")) {
              this.userIdentity = "Buenavista";
              this.connectionStatus = "Identity: Brgy. Buenavista";
              this.statusColor = "green";
            } else {
              this.userIdentity = displayName;
              this.connectionStatus = "Identity determined from geocoding!";
              this.statusColor = "green";
            }
          } else {
            this.userIdentity = "Address not found";
            this.connectionStatus = "❌ Address not found";
            this.statusColor = "red";
          }
        })
        .catch((error) => {
          console.error("Error fetching location:", error);
          this.connectionStatus = `❌ Error: ${error.message}`;
          this.statusColor = "red";
        });
    },

    updateMapPosition(latitude, longitude) {
      this.map.setCenter([longitude, latitude]);
      this.map.setZoom(15);

      if (this.marker) {
        this.marker.remove();
      }

      this.marker = new maplibregl.Marker({
        element: this.createCustomIcon(),
      })
        .setLngLat([longitude, latitude])
        .addTo(this.map);
    },

   startRecording() {
  // Check if the device is mobile or desktop
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);

  if (navigator.mediaDevices) {
    if (isMobile) {
      // For mobile devices, use camera for recording
      navigator.mediaDevices.getUserMedia({ video: true })
        .then((stream) => {
          this.isRecording = true;

          // Create a MediaRecorder instance
          this.mediaRecorder = new MediaRecorder(stream);
          this.mediaRecorder.ondataavailable = (event) => {
            this.recordedChunks.push(event.data);
          };

          // When recording is stopped, create a video file URL
          this.mediaRecorder.onstop = () => {
            const blob = new Blob(this.recordedChunks, {
              type: 'video/webm',
            });
            this.videoURL = URL.createObjectURL(blob);
            this.recordedChunks = [];
          };

          this.mediaRecorder.start();
        })
        .catch((err) => {
          console.error('Error accessing camera:', err);
        });
    } else {
      // For desktop, use screen recording
      if (navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices.getDisplayMedia({ video: true })
          .then((stream) => {
            this.isRecording = true;

            // Create a MediaRecorder instance
            this.mediaRecorder = new MediaRecorder(stream);
            this.mediaRecorder.ondataavailable = (event) => {
              this.recordedChunks.push(event.data);
            };

            // When recording is stopped, create a video file URL
            this.mediaRecorder.onstop = () => {
              const blob = new Blob(this.recordedChunks, {
                type: 'video/webm',
              });
              this.videoURL = URL.createObjectURL(blob);
              this.recordedChunks = [];
            };

            this.mediaRecorder.start();
          })
          .catch((err) => {
            console.error('Error accessing screen:', err);
          });
      } else {
        console.error("Screen recording is not supported on this browser.");
      }
    }
  }
},

    stopRecording() {
      if (this.mediaRecorder && this.isRecording) {
        this.mediaRecorder.stop();
        this.isRecording = false;
      }
    },

    createCustomIcon() {
      const iconUrl = `https://api.geoapify.com/v2/icon/?type=circle&color=%235147d1&size=15&icon=user&iconType=awesome&contentSize=20&scaleFactor=2&apiKey=40ab30f288d142e9bc097f4b490d76f9`;

      const img = document.createElement('img');
      img.src = iconUrl;  // Set the source of the image using Geoapify

      return img;  // Return the image element to be used as a custom marker
    },
  },
};
</script>
