<template>
  <div>
    <label for="date">Select Date:</label>
    <input type="date" v-model="selectedDate" id="date" />

    <p>Selected Date: {{ selectedDate }}</p>
  </div>
</template>

<script>
export default {
  data() {
    return {
      selectedDate: '' // The selected date will be stored here
    };
  }
};
</script>

<style scoped>
/* Optional CSS for styling */
</style>
