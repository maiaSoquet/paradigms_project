<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';

interface AxiosErrorResponse {
  response?: {
    data?: {
      message?: string;
    };
  };
}

const router = useRouter();
const name = ref('');
const email = ref('');
const password = ref('');
const pkg = ref('FREE');
const errorMessage = ref('');
const successMessage = ref('');

const handleRegister = async () => {
  try {
    errorMessage.value = '';
    successMessage.value = '';

    await api.post('/auth/register', {
      name: name.value,
      email: email.value,
      password: password.value,
      package: pkg.value,
    });

    successMessage.value = "Registration successful! Redirecting...";
    setTimeout(() => {
      router.push('/login');
    }, 2000);
  } catch (error: unknown) {
    const axiosError = error as AxiosErrorResponse;
    errorMessage.value = 
      axiosError.response?.data?.message || "An error occurred during registration.";
  }
};
</script>

<template>
  <div class="register-box">
    <h2>Create an Account</h2>
    <form @submit.prevent="handleRegister">
      <div class="form-group">
        <label>Full Name:</label>
        <input type="text" v-model="name" required placeholder="John Doe" />
      </div>

      <div class="form-group">
        <label>Email Address:</label>
        <input type="email" v-model="email" required placeholder="john@example.com" />
      </div>

      <div class="form-group">
        <label>Password (6 characters min):</label>
        <input type="password" v-model="password" required placeholder="••••••••" minlength="6" />
      </div>

      <div class="form-group">
        <label>Tier Tier:</label>
        <select v-model="pkg">
          <option value="FREE">Free Tier (5 photos / day)</option>
          <option value="PRO">Professional Tier (Unlimited)</option>
        </select>
      </div>

      <p v-if="errorMessage" class="error" aria-live="assertive">{{ errorMessage }}</p>
      <p v-if="successMessage" class="success" aria-live="polite">{{ successMessage }}</p>

      <button type="submit">Register</button>
    </form>
  </div>
</template>

<style scoped>
.register-box { max-width: 400px; margin: 40px auto; padding: 30px; border: 1px solid #ccc; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
.form-group { margin-bottom: 15px; text-align: left; }
label { display: block; margin-bottom: 5px; font-weight: bold; }
input, select { width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
button { width: 100%; padding: 10px; background-color: #42b883; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; }
button:hover { background-color: #35495e; }
.error { color: #e74c3c; font-size: 14px; }
.success { color: #2ecc71; font-size: 14px; }
</style>