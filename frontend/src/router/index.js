import { createRouter, createWebHistory } from 'vue-router'
import TanodLogin from '@/views/barangay/Tanod/TanodLogin.vue'
import TanodInterface from '@/views/barangay/Tanod/TanodInterface.vue'
import StartedViews from '@/views/user/StartedViews.vue'
import LoginAdmin from '@/views/barangay/LoginAdmin.vue'
import VerifiedReports from '@/components/barangay/VerifiedReports.vue'
import AssigningTanod from '@/components/barangay/AssigningTanod.vue'
import BarangayProto from '@/views/barangay/BarangayProto.vue'
import CitenzenProt from '@/views/user/ProtoReporting.vue'
import TanodRegistration from '@/components/barangay/TanodRegistration.vue'
import UnverifiedReports from '@/components/barangay/UnverifiedReports.vue'
import Markyourlocation from '@/views/barangay/Tanod/MarkYourLocation.vue'
import TanodDashboard from '@/views/barangay/Tanod/TanodDashboard.vue'
import TestingView from '@/views/TestView.vue'
import HistoryVue from '@/components/barangay/HistoryVue.vue'

//About Us
import AboutView from '@/components/AboutUs/AboutView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    //Personal info
    {path: '/about-us', name: 'about-us', component: AboutView },

    //testing views
    { path: '/testing', name: 'testing', component: TestingView },
    { path: '/history', name: 'history', component: HistoryVue },


    //user views
    { path: '/', name: 'started', component: StartedViews },
    { path: '/proto-reporting', name: 'proto-reporting', component: CitenzenProt },

    //tanod views
    { path: '/tanod-login', name: 'tanod-login', component: TanodLogin },
    { path: '/tanod-interface', name: 'tanod-interface', component: TanodInterface },
    { path: '/mark-your-location', name: 'mark-your-location', component: Markyourlocation },
    { path: '/tanod-dashboard', name: 'tanod-dashboard', component: TanodDashboard },

    //barangay views
    { path: '/verified-reports', name: 'verified-reports', component: VerifiedReports },
    { path: '/unverified-reports', name: 'unverified-reports', component: UnverifiedReports },
    { path: '/tanod-registration', name: 'tanod-registration', component: TanodRegistration },
    { path: '/assigning-tanod', name: 'assigning-tanod', component: AssigningTanod },
    { path: '/login-admin', name: 'login-admin', component: LoginAdmin },
    { path: '/reports-list', name: 'reports-list', component: BarangayProto },
  ],
})

export default router
