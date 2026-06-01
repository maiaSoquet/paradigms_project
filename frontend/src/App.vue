<script setup lang="ts">
// Plus besoin d'importer LoginView ici, le routeur s'en charge !
</script>

<template>
  <div class="app-container">
    <header class="app-header">
      <h1>Gallery App</h1>
      <nav class="nav-links">
        <router-link to="/login">Connexion</router-link> | 
        <router-link to="/register">Inscription</router-link>
      </nav>
    </header>

    <main class="app-content">
      <RouterView />
    </main>
  </div>
</template>

<style>
.app-container {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}
.app-header {
  text-align: center;
  border-bottom: 2px solid #eaeaea;
  padding-bottom: 20px;
  margin-bottom: 30px;
}
.nav-links a {
  color: #42b883;
  text-decoration: none;
  font-weight: bold;
  padding: 0 10px;
}
.nav-links a.router-link-active {
  color: #35495e;
  text-decoration: underline;
}
.app-content {
  min-height: 400px;
}
</style>