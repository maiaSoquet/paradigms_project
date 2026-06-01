<script setup lang="ts">
import { ref } from 'vue';
import api from '../services/api';
import { useRouter } from 'vue-router';

interface AxiosErrorResponse {
  response?: {
    data?: {
      message?: string;
    };
  };
}

interface LoginResponse {
  access_token: string;
}

const email = ref('');
const password = ref('');
const errorMessage = ref('');
const router = useRouter();

const handleLogin = async () => {
  try {
    errorMessage.value = '';
    
    const response = await api.post('/auth/login', {
      email: email.value,
      password: password.value,
    });

    if (response.data && response.data.access_token) {
      const data = response.data as LoginResponse;
      localStorage.setItem('token', data.access_token);
      await router.push('/gallery');
    }
  } catch (error: unknown) {
    const axiosError = error as AxiosErrorResponse;
    errorMessage.value = 
      axiosError.response?.data?.message || 'An error occurred during login.';
  }
};
</script>

<template>
  <div class="login-box">
    <h2>Sign In</h2>
    
    <form @submit.prevent="handleLogin">
      <div class="form-group">
        <label>Email Address:</label>
        <input type="email" v-model="email" required placeholder="example@test.com" />
      </div>

      <div class="form-group">
        <label>Password:</label>
        <input type="password" v-model="password" required placeholder="••••••••" />
      </div>

      <p v-if="errorMessage" class="error" aria-live="assertive">{{ errorMessage }}</p>

      <button type="submit">Login</button>
      
      <button 
        type="button" 
        @click="router.push('/gallery')" 
        class="btn-guest"
      >
        Browse as Guest (Anonymous) 
      </button>
    </form>
  </div>
</template>

<style scoped>
.login-box { max-width: 400px; margin: 60px auto; padding: 30px; border: 1px solid #ccc; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
.form-group { margin-bottom: 15px; text-align: left; }
label { display: block; margin-bottom: 5px; font-weight: bold; }
input { width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
button { width: 100%; padding: 10px; background-color: #42b883; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; }
button:hover { background-color: #35495e; }
.error { color: #e74c3c; font-size: 14px; }
.btn-guest { background-color: #7f8c8d; margin-top: 10px; }
.btn-guest:hover { background-color: #95a5a6; }
</style>