import { motion } from "framer-motion";
import Footer from "@/components/Footer";

const PrivacyPage = () => (
  <main className="min-h-screen bg-background pt-24 pb-12">
    <div className="container mx-auto px-4 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: March 11, 2026</p>

        <div className="prose prose-invert max-w-none space-y-6">
          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">1. Information We Collect</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We collect information you provide directly, such as your email address, username, and profile details. We also automatically collect usage data including watch history, preferences, and device information to improve your experience.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">2. How We Use Your Information</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We use your information to: (a) provide and maintain the Service; (b) personalize your experience with recommendations; (c) track your watch progress across devices; (d) communicate with you about updates and support; (e) improve and optimize our platform.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">3. Data Storage and Security</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Your data is stored securely using industry-standard encryption and security practices. We use secure authentication systems and encrypted connections (HTTPS) for all data transfers. Passwords are hashed and never stored in plain text.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">4. Cookies and Tracking</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We use local storage and session tokens for authentication and to remember your preferences. We do not use third-party advertising trackers. Analytics data is used solely to improve the Service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">5. Data Sharing</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We do not sell your personal data to third parties. We may share anonymized, aggregated data for analytics purposes. We may disclose information if required by law or to protect our rights.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">6. Your Rights</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You have the right to: (a) access your personal data; (b) correct inaccurate data; (c) request deletion of your data; (d) export your data; (e) opt out of non-essential communications. Contact us to exercise these rights.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">7. Children's Privacy</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Akira+ is not intended for children under 13. We do not knowingly collect personal information from children under 13. If you believe we have collected such information, please contact us immediately.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">8. Changes to This Policy</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you of significant changes via email or a prominent notice on our platform.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">9. Contact Us</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              For privacy-related inquiries, contact us at <a href="mailto:support@sevenstudio.digital" className="text-primary hover:underline">support@sevenstudio.digital</a>.
            </p>
          </section>
        </div>
      </motion.div>
    </div>
    <Footer />
  </main>
);

export default PrivacyPage;
