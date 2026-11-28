import { createRouter, createWebHistory } from 'vue-router';

import { setUnauthorizedHandler } from '@/api/axios';
import { clearAuthSession, fetchCurrentUser, getCachedUser, getStoredToken } from '@/api/auth';
import LoginForm from '@/components/LoginForm.vue';
import UploadForm from '@/components/UploadForm.vue';
import AllCertificates from '@/components/AllCertificates.vue';
import CertificateInfo from '@/components/CertificateInfo.vue';
import AdminPanel from '@/components/AdminPanel.vue';

const APP_TITLE = 'Расшифровка казачьих грамот';

export const routes = [
    {
        path: '/',
        name: 'Login',
        component: LoginForm,
        meta: {
            requiresAuth: false,
            title: `Вход — ${APP_TITLE}`
        }
    },
    {
        path: '/upload',
        name: 'Upload',
        component: UploadForm,
        meta: {
            requiresAuth: true,
            title: `Загрузка грамоты — ${APP_TITLE}`
        }
    },
    {
        path: '/all',
        name: 'AllCertificates',
        component: AllCertificates,
        meta: {
            requiresAuth: true,
            title: `Галерея грамот — ${APP_TITLE}`
        }
    },
    {
        path: '/cossak/:imageId',
        name: 'CertificateInfo',
        component: CertificateInfo,
        meta: {
            requiresAuth: true,
            title: `Грамота — ${APP_TITLE}`
        }
    },
    {
        path: '/admin',
        name: 'AdminPanel',
        component: AdminPanel,
        meta: {
            requiresAuth: true,
            requiresAdmin: true,
            title: `Панель администратора — ${APP_TITLE}`
        }
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        redirect: () => (getStoredToken() ? '/all' : '/')
    }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

router.beforeEach(async (to) => {
    const token = getStoredToken();

    if (to.meta.requiresAuth && !token) {
        return { name: 'Login' };
    }

    if (to.name === 'Login' && token) {
        return { name: 'AllCertificates' };
    }

    if (to.meta.requiresAdmin) {
        let user = getCachedUser();
        if (!user?.role) {
            try {
                user = await fetchCurrentUser();
            } catch {
                user = null;
            }
        }
        if (user?.role !== 'ADMIN') {
            return { name: 'AllCertificates' };
        }
    }
});

router.afterEach((to) => {
    if (to.meta?.title) {
        document.title = to.meta.title;
    }
});

setUnauthorizedHandler(() => {
    clearAuthSession();
    if (router.currentRoute.value.name !== 'Login') {
        router.push({ name: 'Login' });
    }
});

export default router;