import { lazy } from "react";

export const AboutPage = lazy(() => import("./About.page"));
export const PartnersPage = lazy(() => import("./Partners.page"));
export const BlogPage = lazy(() => import("./Blog.page"));
export const BlogArticlePage = lazy(() => import("./BlogArticle.page"));
export { default as HomePage } from "./Home.page";
export const EmployersPage = lazy(() => import("./Employers.page"));
export const WorkersPage = lazy(() => import("./Workers.page"));
export const HowItWorksPage = lazy(() => import("./HowItWorks.page"));
export const ContactPage = lazy(() => import("./Contact.page"));
export const JobCategoriesPage = lazy(() => import("./JobCategories.page"));
export const JobCategoryDetailPage = lazy(() => import("./JobCategoryDetail.page"));
export const PricingPage = lazy(() => import("./Pricing.page"));
export const FaqPage = lazy(() => import("./Faq.page"));
export const PublicPolicyPage = lazy(() => import("./PublicPolicy.page"));
export const DownloadPage = lazy(() => import("./Download.page"));
export const BusinessPage = lazy(() => import("./Business.page"));
