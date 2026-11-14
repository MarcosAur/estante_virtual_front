import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import { setApiRouter } from './api/client';
import './style.css';
import App from './App.vue';

const app = createApp(App);

setApiRouter(router);

app.use(createPinia());
app.use(router);

app.mount('#app');
