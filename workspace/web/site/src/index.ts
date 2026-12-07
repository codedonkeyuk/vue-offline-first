import { createApp } from "vue";
import App from "./App.vue";
import { createrecordDbPlugin } from "@vue-offline-first/web-worker-db";
import router from "./router/router.js";

const app = createApp(App);

app.use(createrecordDbPlugin("record_search_local"));
app.use(router);
app.mount("#root");
