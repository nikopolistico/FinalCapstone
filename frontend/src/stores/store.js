// store.js or store module
import { createStore } from 'vuex'

export default createStore({
  state: {
    userIdentity: localStorage.getItem('userIdentity') || '', // Persist user identity in localStorage
  },
  mutations: {
    setUserIdentity(state, identity) {
      state.userIdentity = identity
      localStorage.setItem('userIdentity', identity) // Save to localStorage
    },
    clearUserIdentity(state) {
      state.userIdentity = ''
      localStorage.removeItem('userIdentity') // Remove from localStorage
    },
  },
  actions: {
    setUserIdentity({ commit }, identity) {
      commit('setUserIdentity', identity)
    },
    clearUserIdentity({ commit }) {
      commit('clearUserIdentity')
    },
  },
})
