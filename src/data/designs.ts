import chatSystemDiagram from "../assets/chat-system.png";
import cloudStorageDiagram from "../assets/cloud-storage.png";
import collaborativeTextDiagram from "../assets/collaborative-text-editor.png";
import distributedJobSchedulerDiagram from "../assets/distributed-job-scheduler.png";
import distributedLoggingDiagram from "../assets/distrubuted-logging.png";
import ecommerceDiagram from "../assets/e-commerce.png";
import foodDeliveryDiagram from "../assets/food-delivery.png";
import hotelBookingeDiagram from "../assets/hotel-booking.png";
import leaderBoardDiagram from "../assets/leaderboard.png";
import lmsDiagram from "../assets/lms.png";
import notificationSystemDiagram from "../assets/notification-system.png";
import paymentGatewayDiagram from "../assets/payment-gateway.png";
import rideSharingDiagram from "../assets/ride-sharing.png";
import socialPlatformDiagram from "../assets/social-platform.png";
import stockBrokerDiagram from "../assets/stock-broker.png";
import ticketBookingDiagram from "../assets/tickect-booking-system.png";
import urlShortenerDiagram from "../assets/url-shortener.png";
import videoSteamceDiagram from "../assets/video-streaming.png";
import emailSystemDiagram from "../assets/email-system.png";
import rateLimitingDiagram from "../assets/rate-limiting.png";

export type Design = {
  id: string;
  title: string;
  diagram?: string;
  tags: string[];
  category: "backend" | "infrastructure" | "data" | string;
  overview: string;
};

export const designs: Design[] = [
  {
    id: "payment-gateway",
    title: "Payment Gateway",
    diagram: paymentGatewayDiagram,
    tags: ["Backend", "Payments Gateway", "Fintech"],
    category: "fintech",
    overview:
      "Our payment gateway is a high‑performance, PCI‑DSS compliant orchestration platform that allows millions of merchants to accept card payments securely. It abstracts the complexity of tokenisation, processor routing, and reconciliation behind a simple API, turning raw card data into a non‑sensitive token before forwarding transactions to Visa, Mastercard, and other networks.",
  },
  {
    id: "stock-broker",
    title: "Stock Trading Broker",
    diagram: stockBrokerDiagram,
    tags: ["Meristem", "Trading", "Stock Broker"],
    category: "fintech",
    overview:
      "End‑to‑end design of a retail trading platform that integrates with NGX. It covers user onboarding, real‑time market data, order placement through multiple order types, portfolio tracking, and fund management. The system must handle 100K+ orders/min during peaks, deliver sub‑50ms price updates, and guarantee no order loss, no duplicate trades, and no overdraft.",
  },
  {
    id: "e-commerce",
    title: "E-Commerce Platform",
    diagram: ecommerceDiagram,
    tags: ["Backend", "E-Commerce", "Kafka"],
    category: "backend",
    overview:
      "E-Commerce Platform for 10M MAU. A production‑ready design that balances high availability for browsing/search with strong consistency for inventory and payments. The architecture is built around polyglot persistence, event‑driven decoupling, and distributed locking to prevent overselling – all while keeping the system easy to understand, operate, and scale.",
  },
  {
    id: "leaderboard",
    title: "LeaderBoard & Trending",
    diagram: leaderBoardDiagram,
    tags: ["Trending", "LeaderBoard"],
    category: "backend",
    overview:
      "A unified ranking platform for songs, videos, game leaderboards, and dynamic content lists.",
  },
    {
    id: "email-system",
    title: "Email System",
    diagram: emailSystemDiagram,
    tags: ["Gamil", "Email"],
    category: "backend",
    overview:
      "A cloud‑scale email platform (similar to Gmail)",
  },
  {
    id: "notification-system",
    title: "Notification System",
    diagram: notificationSystemDiagram,
    tags: ["Notifications", "Push", "Email", "APN", "FCM"],
    category: "backend",
    overview:
      "A multi-channel notification platform (email, SMS, push, in-app) that must handle 1M+ notifications/min at peak, guarantee at-least-once delivery, and provide real-time delivery for critical messages (<10s). ",
  },
  {
    id: "ride-sharing",
    title: "Ride Sharing",
    diagram: rideSharingDiagram,
    tags: ["Uber", "Ride Sharing"],
    category: "backend",
    overview:
      "A global ride‑hailing platform with millions of users and hundreds of thousands of concurrent trips.",
  },
  {
    id: "food-delivery",
    title: "Food Delivery",
    diagram: foodDeliveryDiagram,
    tags: ["Food Delivery", "Restaurants"],
    category: "backend",
    overview:
      "A global food delivery platform that will handle 50M users, 1M restaurants, and 10M orders/day with peak bursts of 100K orders/hour. The system must feel instant: <500ms for restaurant search, <2s for checkout, real‑time tracking with 10-20s location updates, and exactly‑once payment processing.",
  },
  {
    id: "rate-limiting",
    title: "Rate Limiting",
    diagram: rateLimitingDiagram,
    tags: ["Rate Limiting", "Backend"],
    category: "backend",
    overview:
      "A production‑ready rate limiting design for an API platform processing 1M requests per second. The solution must enforce configurable limits per client tier with ultra‑low latency (<5ms) and favour availability over strict consistency. Every design decision is explained, and improvements over typical patterns are highlighted.",
  },
  {
    id: "chat-system",
    title: "Chat Application",
    diagram: chatSystemDiagram,
    tags: ["Chat", "WhatsApp"],
    category: "backend",
    overview:
      "Our chat platform is designed to serve 1 billion users and 100 billion daily messages by pairing a sharded WebSocket gateway layer (scaling to 100M concurrent connections via consistent hashing) with a write‑optimized Cassandra message store partitioned by conversation ID, a Redis cluster for ephemeral presence, WebSocket registration, and offline message streams, and a direct‑to‑S3 media pipeline fronted by a CDN.",
  },
  {
    id: "social-platform",
    title: "Social Platform",
    diagram: socialPlatformDiagram,
    tags: ["Social Platform"],
    category: "backend",
    overview:
      "A global social platform that must support 500M daily active users, 100M posts/day, 10TB media uploads daily, and a read‑heavy interaction pattern (100:1 reads/writes).",
  },
  {
    id: "lms",
    title: "Learning Management System (LMS)",
    diagram: lmsDiagram,
    tags: ["Udemy", "Online Learning", "Online Learning Platform"],
    category: "backend",
    overview:
      "Resilient architecture for a global learning management system handling millions of students, 100K+ courses, and petabytes of video content. The design prioritises availability for video streaming, consistency for payments, and developer velocity through asynchronous, event‑driven flows. Key decisions are explained with trade‑offs, and a set of practical improvements to the initial proposal is included.",
  },
  {
    id: "collaborative-text-editor",
    title: "Collaborative Text Editor",
    diagram: collaborativeTextDiagram,
    tags: ["RealTime", "Collaborative Text Editor"],
    category: "backend",
    overview:
      "Enable millions of users to create, share, and collaboratively edit rich documents in real time, with offline support, version history, and auto‑save—while maintaining consistency and <300ms latency.",
  },
  {
    id: "url-shortener",
    title: "URL Shortener",
    diagram: urlShortenerDiagram,
    tags: ["Backend"],
    category: "backend",
    overview:
      "We’re building a service that takes long URLs and creates short, unique links (like bit.ly/abc123).\
The core challenge: guarantee uniqueness while handling billions of redirects per day with sub‑100ms latency.\
This document presents a pragmatic, production‑ready architecture with clear trade‑offs.",
  },
  {
    id: "ticket-booking-system",
    title: "Ticket Booking System",
    diagram: ticketBookingDiagram,
    tags: ["Backend", "Booking"],
    category: "backend",
    overview:
      "We’re building a high‑scale event ticketing platform for 100 M daily active users that combines fast, eventually‑consistent search with a bulletproof, CP‑oriented booking path to guarantee zero double‑bookings. A search service backed by Elasticsearch and kept fresh via a Cassandra‑to‑Kafka CDC pipeline handles the heavy read traffic, while the booking service uses a layered Redis‑distributed‑lock + PostgreSQL‑pessimistic‑lock pattern to atomically hold and confirm seats under massive concurrent spikes.",
  },
  {
    id: "video-streaming",
    title: "Video Streaming (OTT)",
    diagram: videoSteamceDiagram,
    tags: ["Infrastructure", "OTT", "Video Streaming"],
    category: "backend",
    overview:
      "A production-ready architecture for a video streaming service serving 200M users, 20M DAU, with adaptive 4K streaming, content search, and subscription management. We’ve intentionally streamlined the design, highlighting only the critical components, the rationale behind each choice, and how we’ll deploy and scale cost‑effectively.",
  },
  {
    id: "distributed-job-scheduler",
    title: "Distributed Job Scheduler",
    diagram: distributedJobSchedulerDiagram,
    tags: ["Distributed", "Job Scheduler"],
    category: "backend",
    overview:
      "We’re building a high‑throughput, at‑least‑once job scheduler that can handle millions of jobs per day with thousands of new jobs per second.",
  },
  {
    id: "distributed-logging",
    title: "Distributed Logging",
    diagram: distributedLoggingDiagram,
    tags: ["Logging", "Distributed"],
    category: "backend",
    overview:
      "A centralized log management platform that ingests logs from thousands of services and agents, processes them in real time, makes them searchable within seconds, and archives them cost‑effectively. The design must handle 100K–1M logs/second, provide <5s end‑to‑end latency, and guarantee zero data loss while keeping operational complexity and costs under control.",
  },
  {
    id: "hotel-booking",
    title: "Hotel Booking",
    diagram: hotelBookingeDiagram,
    tags: ["Hotel", "Booking"],
    category: "backend",
    overview:
      "A global hotel booking platform supporting 50M users, 1M hotels, and 100M daily searches, with strong guarantees where it matters.",
  },
  {
    id: "cloud-storage",
    title: "Distributed Storage",
    diagram: cloudStorageDiagram,
    tags: ["Cloud Storage", "Google Drive"],
    category: "backend",
    overview:
      "A multi-region, scalable file storage and sync platform handling billions of files, with resumable uploads, version history, sharing, and cross-device sync.",
  },
];
