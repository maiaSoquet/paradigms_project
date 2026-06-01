<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import { jwtDecode } from 'jwt-decode'; // ✅ Importation du décodeur

interface Photo {
  id: number;
  title: string;
  description?: string;
  url: string;
  hashtags: string[];
  userId: number;
  createdAt: string;
  user?: {
    name: string;
  };
}

interface DecodedToken {
  sub: number; // L'ID de l'utilisateur connecté
  email: string;
  role: string;
  package: string;
}

interface AxiosErrorResponse {
  response?: {
    data?: {
      message?: string;
    };
  };
}

const router = useRouter();
const photos = ref<Photo[]>([]);

const title = ref('');
const description = ref('');
const hashtagsInput = ref('');
const fileInput = ref<HTMLInputElement | null>(null);
const searchQuery = ref('');

const errorMessage = ref('');
const successMessage = ref('');

// Gestion des rôles et de l'utilisateur connecté
const isAuthenticated = ref(!!localStorage.getItem('token'));
const currentUserId = ref<number | null>(null);
const currentUserRole = ref<string | null>(null);

// Gestion du filtre d'affichage : 'ALL' ou 'MINE'
const currentTab = ref<'ALL' | 'MINE'>('ALL');

// Gestion de l'édition locale
const editingPhotoId = ref<number | null>(null);
const editDescription = ref('');
const editHashtags = ref('');

// Extraction des infos du token au démarrage
const extractUserInfo = () => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const decoded = jwtDecode<DecodedToken>(token);
      currentUserId.value = decoded.sub;
      currentUserRole.value = decoded.role;
    } catch (e) {
      console.error("Failed to decode token", e);
    }
  }
};

const fetchPhotos = async () => {
  try {
    const response = await api.get<Photo[]>('/photos', {
      params: { search: searchQuery.value },
    });
    photos.value = response.data;
    console.log("Photos reçues du serveur :", response.data);
  } catch (error: unknown) {
    errorMessage.value = "Impossible to load photos.";
  }
};

// Pipeline fonctionnel de filtrage (Idéal pour l'Outcome O5)
const displayedPhotos = computed(() => {
  if (currentTab.value === 'MINE' && currentUserId.value) {
    return photos.value.filter(photo => photo.userId === currentUserId.value);
  }
  return photos.value;
});

const clearSearch = async () => {
  searchQuery.value = '';
  await fetchPhotos();
};

onMounted(() => {
  extractUserInfo();
  fetchPhotos();
});

const startEdit = (photo: Photo) => {
  editingPhotoId.value = photo.id;
  editDescription.value = photo.description || '';
  editHashtags.value = photo.hashtags.join(', ');
};

const cancelEdit = () => {
  editingPhotoId.value = null;
};

const handleUpdate = async (photoId: number) => {
  try {
    errorMessage.value = '';
    const hashtagsArray = editHashtags.value
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag !== '');

    await api.patch(`/photos/${photoId}`, {
      description: editDescription.value,
      hashtags: hashtagsArray
    });

    successMessage.value = "Photo metadata updated successfully!";
    editingPhotoId.value = null;
    await fetchPhotos();
  } catch (error: unknown) {
    errorMessage.value = "Failed to update photo metadata.";
  }
};

const handleUpload = async () => {
  try {
    errorMessage.value = '';
    successMessage.value = '';

    if (!fileInput.value?.files?.[0]) {
      errorMessage.value = "Please select an image file.";
      return;
    }

    const formData = new FormData();
    formData.append('file', fileInput.value.files[0]);
    formData.append('title', title.value);
    formData.append('description', description.value);
    formData.append('hashtags', hashtagsInput.value);

    await api.post('/photos/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    successMessage.value = "Photo uploaded successfully!";
    title.value = '';
    description.value = '';
    hashtagsInput.value = '';
    if (fileInput.value) fileInput.value.value = '';
    
    await fetchPhotos();
  } catch (error: unknown) {
    const axiosError = error as AxiosErrorResponse;
    errorMessage.value = axiosError.response?.data?.message || "An error occurred during upload.";
  }
};

const triggerDownload = async (photoUrl: string, photoTitle: string) => {
  try {
    const response = await api.get(`http://localhost:3000/${photoUrl.replace(/\\/g, '/')}`, {
      responseType: 'blob',
    });
    const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', `${photoTitle || 'download'}.jpg`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch (error: unknown) {
    errorMessage.value = "Failed to download the original photo file.";
  }
};

const handleDelete = async (photoId: number) => {
  if (!confirm("Are you sure you want to delete this photo?")) return;
  try {
    errorMessage.value = '';
    await api.delete(`/photos/${photoId}`);
    successMessage.value = "Photo successfully deleted.";
    await fetchPhotos();
  } catch (error: unknown) {
    const axiosError = error as AxiosErrorResponse;
    errorMessage.value = axiosError.response?.data?.message || "Unauthorized action.";
  }
};

const logout = () => {
  localStorage.removeItem('token');
  router.push('/login');
};
</script>


<template>
  <div class="gallery-container">
    <div class="gallery-header">
      <h2>My Private Gallery</h2>
      <button v-if="isAuthenticated" @click="logout" class="btn-logout">Logout</button>
      <button v-else @click="router.push('/login')" class="btn-login-redirect">Sign In</button>
    </div>

    <div v-if="isAuthenticated" class="upload-section">
      <h3>Upload a New Photo</h3>
      <form @submit.prevent="handleUpload" class="upload-form">
        <div class="form-inputs">
          <input type="text" v-model="title" placeholder="Photo title *" required />
          <input type="text" v-model="description" placeholder="Description (optional)" />
          <input type="text" v-model="hashtagsInput" placeholder="Hashtags (comma separated: travel,nature)" />
          <input type="file" ref="fileInput" accept="image/*" required />
        </div>
        <button type="submit" class="btn-upload">Upload</button>
      </form>
      <p v-if="errorMessage" class="error" aria-live="assertive">{{ errorMessage }}</p>
      <p v-if="successMessage" class="success" aria-live="polite">{{ successMessage }}</p>
    </div>

    <div v-if="isAuthenticated" class="gallery-tabs">
      <button 
        @click="currentTab = 'ALL'" 
        :class="{ active: currentTab === 'ALL' }"
        class="tab-button"
      >
        Global Feed (All Photos)
      </button>
      <button 
        @click="currentTab = 'MINE'" 
        :class="{ active: currentTab === 'MINE' }"
        class="tab-button"
      >
        My Space (My Photos Only)
      </button>
    </div>

    <div class="search-section">
      <form @submit.prevent="fetchPhotos" class="search-form">
        <div class="search-input-container">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="Search exact hashtag or author..." 
          />
          <button 
            v-if="searchQuery" 
            type="button" 
            @click="clearSearch" 
            class="btn-clear"
            title="Clear filter"
          >
            ✖
          </button>
        </div>
        <button type="submit" class="btn-search">Search</button>
      </form>
    </div>

    <div v-if="displayedPhotos.length === 0" class="no-photos">
      <p>No photos found in this view.</p>
    </div>

    <div v-else class="photos-grid">
      <div v-for="photo in displayedPhotos" :key="photo.id" class="photo-card">
        <img :src="`http://localhost:3000/${photo.url.replace(/\\/g, '/')}`" :alt="photo.title" />
        
        <div class="photo-card-content">
          <div class="photo-info">
            <h4>{{ photo.title }}</h4>
            <div class="photo-actions">
              <button 
                type="button"
                @click="triggerDownload(photo.url, photo.title)" 
                class="btn-download-icon"
                title="Download original photo"
              >⬇️</button>
              
              <template v-if="isAuthenticated && (photo.userId === currentUserId || currentUserRole === 'ADMIN')">
                <button 
                  v-if="editingPhotoId !== photo.id"
                  @click="startEdit(photo)" 
                  class="btn-edit-icon" 
                  title="Edit metadata"
                >📝</button>
                <button @click="handleDelete(photo.id)" class="btn-delete" title="Delete photo">🗑️</button>
              </template>
            </div>
          </div>

          <div class="photo-metadata">
            <span class="photo-author">By {{ photo.user?.name || 'Unknown' }}</span>
            <span class="photo-date">
              • {{ new Date(photo.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }}
            </span>
          </div>

          <div v-if="editingPhotoId === photo.id" class="edit-zone">
            <input type="text" v-model="editDescription" placeholder="Update description..." class="input-edit" />
            <input type="text" v-model="editHashtags" placeholder="tags, separation, comma" class="input-edit" />
            <div class="edit-buttons">
              <button @click="handleUpdate(photo.id)" class="btn-save">Save</button>
              <button @click="cancelEdit" class="btn-cancel">Cancel</button>
            </div>
          </div>

          <div v-else class="display-zone">
            <p v-if="photo.description" class="photo-description">
              {{ photo.description }}
            </p>
            <div v-if="photo.hashtags && photo.hashtags.length > 0" class="hashtags-container">
              <span v-for="(tag, index) in photo.hashtags" :key="index" class="hashtag">
                #{{ tag }}
              </span>
            </div>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.gallery-container { padding: 20px; }
.gallery-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
.btn-logout { background-color: #e74c3c; color: white; border: none; padding: 8px 15px; border-radius: 4px; cursor: pointer; transition: background-color 0.2s; }
.btn-logout:hover { background-color: #c0392b; }
.upload-section { background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 40px; border: 1px solid #eee; }
.upload-form { display: flex; gap: 15px; flex-wrap: wrap; }
.upload-form input[type="text"] { flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
.btn-upload { background-color: #42b883; color: white; border: none; padding: 8px 20px; border-radius: 4px; cursor: pointer; font-weight: bold; }
.btn-upload:hover { background-color: #35495e; }
.photos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 25px; }
.photo-card { border: 1px solid #ddd; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 5px rgba(0,0,0,0.05); background: white; display: flex; flex-direction: column; }
.photo-card img { width: 100%; height: 200px; object-fit: cover; }
.photo-card-content { padding: 15px; display: flex; flex-direction: column; gap: 10px; flex-grow: 1; }
.photo-info { display: flex; justify-content: space-between; align-items: center; }
.photo-info h4 { margin: 0; font-size: 16px; color: #2c3e50; }
.hashtags-container { display: flex; flex-wrap: wrap; gap: 6px; }
.hashtag { background-color: #e8f8f5; color: #16a085; padding: 3px 8px; border-radius: 12px; font-size: 12px; font-weight: 500; }
.btn-delete { background-color: transparent; color: #e74c3c; border: 1px solid #e74c3c; padding: 5px 10px; border-radius: 4px; cursor: pointer; transition: all 0.2s; font-size: 13px; }
.btn-delete:hover { background-color: #e74c3c; color: white; }
.error { color: #e74c3c; font-weight: bold; margin-top: 10px; font-size: 14px; }
.success { color: #2ecc71; font-weight: bold; margin-top: 10px; font-size: 14px; }
.no-photos { text-align: center; color: #777; margin-top: 40px; }
.search-section { margin-bottom: 25px; }
.search-section input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 15px; box-sizing: border-box;}
.search-section { margin-bottom: 25px; }
.search-form { display: flex; gap: 10px; }
.search-input-container { position: relative; flex: 1; }
.search-input-container input { width: 100%; padding: 12px 40px 12px 12px; /* Right padding leaves space for the cross */ border: 1px solid #ddd; border-radius: 6px; font-size: 15px; box-sizing: border-box; }
.btn-clear { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #95a5a6; cursor: pointer; font-size: 14px; padding: 0; }
.btn-clear:hover { color: #e74c3c; }
.btn-search { background-color: #35495e; color: white; border: none; padding: 0 25px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 15px; transition: background-color 0.2s; }
.btn-search:hover { background-color: #2c3e50; }
.photo-actions { display: flex; gap: 10px; align-items: center; }
.btn-download-icon { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; background-color: #f8f9fa; border: 1px solid #ced4da; border-radius: 6px; cursor: pointer; text-decoration: none; font-size: 16px; transition: all 0.2s ease; }
.btn-download-icon:hover { background-color: #e9ecef; border-color: #adb5bd; transform: scale(1.05); /* Effet discret de pop au survol */ }
.btn-delete { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; background: transparent; border: 1px solid #e74c3c; border-radius: 6px; cursor: pointer; font-size: 14px; transition: all 0.2s ease; }
.btn-delete:hover { background-color: #e74c3c; color: white; transform: scale(1.05); }
.photo-metadata { display: flex; gap: 5px; font-size: 12px; color: #95a5a6; margin-top: -5px; /* On rapproche les métadonnées du titre */ margin-bottom: 5px; }
.photo-author { font-weight: 600; color: #7f8c8d; }
.photo-date { font-style: italic; }
.btn-edit-icon { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; background: transparent; border: 1px solid #f39c12; border-radius: 6px; cursor: pointer; font-size: 14px; transition: all 0.2s ease; }
.btn-edit-icon:hover { background-color: #f39c12; transform: scale(1.05); }
.edit-zone { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; }
.input-edit { padding: 6px; border: 1px solid #ccc; border-radius: 4px; font-size: 13px; }
.edit-buttons { display: flex; gap: 5px; }
.btn-save { background-color: #2ecc71; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 12px; }
.btn-cancel { background-color: #95a5a6; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 12px; }
.btn-login-redirect { background-color: #42b883; color: white; border: none; padding: 8px 15px; border-radius: 4px; cursor: pointer; font-weight: bold; transition: background-color 0.2s; }
.btn-login-redirect:hover { background-color: #35495e; }

.gallery-tabs {
  display: flex;
  gap: 15px;
  margin-bottom: 25px;
  border-bottom: 2px solid #eee;
  padding-bottom: 10px;
}
.tab-button {
  background: none;
  border: none;
  padding: 10px 20px;
  font-size: 15px;
  font-weight: bold;
  color: #7f8c8d;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 4px;
}
.tab-button:hover {
  color: #35495e;
  background-color: #f8f9fa;
}
.tab-button.active {
  color: #42b883;
  background-color: #e8f8f5;
  border-bottom: 2px solid #42b883;
}
</style>