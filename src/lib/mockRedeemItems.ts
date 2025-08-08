import { RedeemItem } from '@/types/store';

export const mockRedeemItems: RedeemItem[] = [
  {
    id: 'redeem-1',
    name: '$20 Amazon Gift Card',
    description: 'Redeem your TASK tokens for a $20 Amazon gift card. Use it to buy anything on Amazon!',
    category: 'Gift Cards',
    price: 2000,
    imageUrl: 'https://www.cmwlab.com/img/giftcards/amazon20.png',
    details: {
      provider: 'Amazon',
      value: 20,
      redemptionSteps: 'A digital code will be sent to your registered email within 24 hours of redemption.'
    },
    inventory: 15,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-2',
    name: '$50 Amazon Gift Card',
    description: 'Redeem your TASK tokens for a $50 Amazon gift card. Use it to buy anything on Amazon!',
    category: 'Gift Cards',
    price: 5000,
    imageUrl: 'https://livecards.net/pl/70355.png',
    details: {
      provider: 'Amazon',
      value: 50,
      redemptionSteps: 'A digital code will be sent to your registered email within 24 hours of redemption.'
    },
    inventory: 10,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-3',
    name: '$20 Uber Eats Gift Card',
    description: 'Fuel your coding sessions with delicious food delivered to your door.',
    category: 'Gift Cards',
    price: 2000,
    imageUrl: 'https://d3dbtxes2rri5w.cloudfront.net/product/51cc345f-449a-497d-9755-d32465654003.webp',
    details: {
      provider: 'Uber Eats',
      value: 20,
      redemptionSteps: 'A digital code will be sent to your registered email within 24 hours of redemption.'
    },
    inventory: 20,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-4',
    name: 'Notion Pro (1 Month)',
    description: 'One month of Notion Pro to organize your coding projects and notes.',
    category: 'Subscriptions',
    price: 800,
    imageUrl: 'https://img.clevup.in/345733/NotionPlus-1723951037032.png?width=600&format=webp',
    details: {
      provider: 'Notion',
      duration: 1,
      redemptionSteps: 'You will receive an email with instructions to activate your subscription within 48 hours.'
    },
    inventory: 50,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-5',
    name: 'GitHub Pro (1 Month)',
    description: 'One month of GitHub Pro for unlimited private repositories and more features.',
    category: 'Subscriptions',
    price: 1000,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR5fTvBqEpyLmHNzZVx0YlKR5wOxFoLRAtZxA&s',
    details: {
      provider: 'GitHub',
      duration: 1,
      redemptionSteps: 'You will receive an email with instructions to activate your subscription within 48 hours.'
    },
    inventory: 50,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-6',
    name: 'CodePen Pro (3 Months)',
    description: 'Three months of CodePen Pro for advanced front-end coding and sharing.',
    category: 'Subscriptions',
    price: 1500,
    imageUrl: 'https://spiralking.com/wp-content/uploads/2019/04/code4.png',
    details: {
      provider: 'CodePen',
      duration: 3,
      redemptionSteps: 'You will receive an email with instructions to activate your subscription within 48 hours.'
    },
    inventory: 25,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-7',
    name: 'Frontend Masters (1 Month)',
    description: 'One month access to Frontend Masters premium courses to level up your skills.',
    category: 'Memberships',
    price: 3000,
    imageUrl: 'https://frontendmasters.github.io/bootcamp/static/FrontendMastersLogo-f72cae0c73fecbb6beecea606d8fabd3-a040c.png',
    details: {
      provider: 'Frontend Masters',
      duration: 1,
      redemptionSteps: 'You will receive an email with instructions to activate your membership within 48 hours.'
    },
    inventory: 10,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-8',
    name: 'LeetCode Premium (1 Month)',
    description: 'One month of LeetCode Premium for company-specific questions and solutions.',
    category: 'Memberships',
    price: 2500,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDSmenJOmnVtEq4x7GhPZw1ox2pcctRmQv2g&s',
    details: {
      provider: 'LeetCode',
      duration: 1,
      redemptionSteps: 'You will receive an email with instructions to activate your membership within 48 hours.'
    },
    inventory: 15,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-9',
    name: 'Mechanical Keyboard Voucher',
    description: '$50 voucher towards a mechanical keyboard from selected partners.',
    category: 'Hardware',
    price: 5000,
    imageUrl: 'https://m.media-amazon.com/images/I/61SfXmllWaL._AC_UF894,1000_QL80_.jpg',
    details: {
      value: 50,
      restrictions: 'Valid for selected mechanical keyboard brands. See redemption email for details.',
      redemptionSteps: 'A voucher code will be sent to your registered email within 48 hours of redemption.'
    },
    inventory: 5,
    dateCreated: new Date().toISOString()
  },
  {
    id: 'redeem-10',
    name: 'Spotify Premium (1 Month)',
    description: 'One month of Spotify Premium for ad-free music while you code.',
    category: 'Subscriptions',
    price: 1000,
    imageUrl: 'https://m.media-amazon.com/images/I/41I68MINTrL._AC_UF1000,1000_QL80_.jpg',
    details: {
      provider: 'Spotify',
      duration: 1,
      redemptionSteps: 'You will receive an email with instructions to activate your subscription within 48 hours.'
    },
    inventory: 30,
    dateCreated: new Date().toISOString()
  }
]; 