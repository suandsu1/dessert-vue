import { createRouter, createWebHistory } from 'vue-router'
import Today     from '../views/Today.vue'
import Order     from '../views/Order.vue'
import Schedule  from '../views/Schedule.vue'
import Members   from '../views/Members.vue'
import Discounts from '../views/Discounts.vue'

const routes = [
  { path: '/',          name: 'Today',     component: Today     },
  { path: '/order',     name: 'Order',     component: Order     },
  { path: '/schedule',  name: 'Schedule',  component: Schedule  },
  { path: '/members',   name: 'Members',   component: Members   },
  { path: '/discounts', name: 'Discounts', component: Discounts },
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router