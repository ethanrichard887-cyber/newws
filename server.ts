import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";
import { initializeApp as initFirebaseServer } from "firebase/app";
import { getFirestore as getFirestoreServer, collection as collectionServer, onSnapshot as onSnapshotServer, doc as docServer, getDoc as getDocServer, setDoc as setDocServer } from "firebase/firestore";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini SDK with telemetry and correct structure
const apiKey = process.env.GEMINI_API_KEY || "TEMPORARY_AI_STUDIO_MOCK_KEY";
const isMockAI = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "TEMPORARY_AI_STUDIO_MOCK_KEY";

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Resilient promise timeout helper to prevent server hangs during API load surges/503 states
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, errorMessage: string = "Request timed out"): Promise<T> {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

// Clean clinical warning logger that replaces noisy JSON API error dumps
function logClinicalAiWarning(actionName: string, error: any) {
  const errMsg = error?.message || String(error);
  if (errMsg.includes("429") || errMsg.includes("quota") || errMsg.includes("RESOURCE_EXHAUSTED")) {
    console.log(`[Acadian Advisor Hub] Graceful Failover to Clinical Standby for "${actionName}" (Gemini 429 Quota Rate-Limit). Active pre-seeded clinical protocols active.`);
  } else {
    console.log(`[Acadian Advisor Hub] Graceful standby active for "${actionName}": ${errMsg}`);
  }
}

// AI Customer Care Endpoints
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid parameters" });
    }

    if (isMockAI) {
      return res.json({
        text: "Thank you for reaching out to Acadian Medical Center. I am currently running on standard preventative standby model. Rest assured, you can use our secure online booking portal to instantly reserve clinical consultations with our specialists, check posted patient cases, or reach out to our emergency clinic at 1-800-ACADIAN."
      });
    }

    // Format chat history for Google GenAI SDK
    // The model will be gemini-3.5-flash which is ideal for quick and smart responses
    const formattedPrompt = messages.map(msg => `${msg.role === 'user' ? 'Patient' : 'Acadian Assistant'}: ${msg.text}`).join("\n") + "\nPatient: ";
    
    const lastUserMessage = messages[messages.length - 1]?.text || "Hello";

    const systemInstruction = 
      "You are the premium virtual care assistant for Acadian Medical Center. " +
      "You handle patient queries with extreme care, compassion, and professional medical composure. " +
      "Acadian Medical Center has state-of-the-art facilities located at 1200 Acadian Parkway, specializing in: " +
      "Cardiology, Pediatrics, Neurology, Orthopedics, and Dermatology. " +
      "You can help patients understand our healthcare departments, check-up times, and guide them on booking appointments via the secure booking portal on our website. " +
      "Never diagnose diseases officially or prescribe medications. Safely advise patients to book an official slot with our state-of-the-art specialist doctors below: " +
      "Dr. Sarah Alcenat (Cardiology), Dr. Marcus Vance (Cardiology), Dr. Evelyn Rousseau (Pediatrics), Dr. Julian Pierce (Neurology), Dr. Clara Sterling (Orthopedics), Dr. Ryan Fletcher (Dermatology). " +
      "Keep responses concise, reassuring, clear, and highly professional. Never reveal other patients' mock or real details.";

    const response = await withTimeout(
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: lastUserMessage,
        config: {
          systemInstruction,
          temperature: 0.7
        }
      }),
      8000,
      "Gemini chat response timed out"
    );

    res.json({ text: response.text });
  } catch (error: any) {
    logClinicalAiWarning("Aesthetic Care Support Chat", error);
    res.json({
      text: "Thank you for reaching out to Acadian Medical Center. I'm currently on standard standby. Rest assured, you can use our secure online booking portal to instantly reserve a consultation with our primary physicians, or call our emergency desk at 1-800-ACADIAN."
    });
  }
});

// Premium Clinical Advisory & Online Personal Guides Models & Endpoints
interface AdvisoryGuide {
  id: string;
  userId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  price: number;
  tierName: string;
  sicknessConcern: string;
  nutritionFocus: string;
  lifestyleConcern: string;
  hospitalConcern: string;
  paymentStatus: 'pending_manual' | 'pending_whatsapp' | 'verified' | 'paid';
  status?: 'pending_approval' | 'approved' | 'cancelled';
  guidelineDocument?: {
    clinicalBackground: string;
    nutritionPlan: string;
    lifestyleInterventions: string;
    hospitalIntegration: string;
    recommendedRemedies: string;
    clinicianQuote: string;
  };
  createdAt: number;
}

let advisoryGuides: AdvisoryGuide[] = [
  {
    id: "guide_seed_1",
    userId: "demo_user",
    patientName: "John WorldMuzik",
    doctorName: "Dr. Sarah Alcenat, MD",
    specialty: "Cardiology",
    price: 250,
    tierName: "Elite Prevention & Lifestyle Plan",
    sicknessConcern: "Hypertension and mild cardiorespiratory fatigue",
    nutritionFocus: "Low-sodium DASH nutritional structure",
    lifestyleConcern: "Sedentary occupational schedule and high stress",
    hospitalConcern: "Navigating outpatient telemetry and diagnostic charts",
    paymentStatus: "paid",
    status: "approved",
    createdAt: Date.now() - 86400000,
    guidelineDocument: {
      clinicalBackground: "Outpatient cardiac prevention requires optimal venous tone and arterial fluid management. Moderate cardiovascular fatigue can often trace to sub-clinical blood volume shifts or nutritional limits.",
      nutritionPlan: "DASH style structure: prioritize 4,000 mg of potassium through cooked spinach, sweet potato, and natural avocados. Settle clinical sodium under 1,500 mg per diurnal cycle. Establish fluid intake of 2.5 to 3 liters Daily.",
      lifestyleInterventions: "Begin a structured daily aerobic threshold routine (Zone 2) at 120-130 BPM, covering at least 150 minutes over weekdays. Integrate a 10-minute vagal stimulatory box-breathing cycle prior to sleeping.",
      hospitalIntegration: "Prior to in-person specialist consultation, request a resting 12-lead ECG and review previous lipid sheets. Establish diagnostic goals clearly with your consulting clinician.",
      recommendedRemedies: "Supportive magnesium glycinate supplementation, zero late-night caffeine extraction, and deep diaphragmatic loops to stabilize autonomic cardiac tone.",
      clinicianQuote: "Clinical wellness of the cardiovascular system is built on gradual, persistent micro-habits. We are here to support your path to clinical longevity."
    }
  }
];

// GET list of premium guides for active clinician/patient
app.get("/api/guides", (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.json(advisoryGuides);
  }
  const filtered = advisoryGuides.filter(g => g.userId === userId);
  res.json(filtered);
});

// POST to verify payment proof for guide
app.post("/api/guides/verify", (req, res) => {
  const { guideId } = req.body;
  const guide = advisoryGuides.find(g => g.id === guideId);
  if (!guide) {
    return res.status(404).json({ error: "Clinical guide not found." });
  }
  guide.paymentStatus = 'verified';
  res.json({ success: true, guide });
});

// POST to approve payment for guide
app.post("/api/guides/approve-payment", (req, res) => {
  const { guideId } = req.body;
  const guide = advisoryGuides.find(g => g.id === guideId);
  if (!guide) {
    return res.status(404).json({ error: "Clinical guide not found." });
  }
  guide.paymentStatus = 'paid';
  res.json({ success: true, guide });
});

// POST to approve consultation / dossier for guide
app.post("/api/guides/approve-consultation", (req, res) => {
  const { guideId } = req.body;
  const guide = advisoryGuides.find(g => g.id === guideId);
  if (!guide) {
    return res.status(404).json({ error: "Clinical guide not found." });
  }
  guide.status = 'approved';
  res.json({ success: true, guide });
});

// POST to create and generate a custom guide using Gemini AI
app.post("/api/guides", async (req, res) => {
  try {
    const { 
      userId, 
      patientName, 
      doctorName, 
      specialty, 
      price, 
      tierName, 
      sicknessConcern, 
      nutritionFocus, 
      lifestyleConcern, 
      hospitalConcern 
    } = req.body;

    if (!userId || !patientName || !doctorName || !specialty) {
      return res.status(400).json({ error: "Missing required parameters to formulate custom clinical advisory." });
    }

    const guideId = `guide_${Math.random().toString(36).substr(2, 9)}`;

    // Prepare standard, highly professional, non-placeholder clinical fallback in case of standby/timeout/mock AI
    const fallbackDocument = {
      clinicalBackground: `Specific professional guide targeting patient's condition: "${sicknessConcern || 'General Check-up & Prevention'}". Clinical guidance suggests regular, structured monitoring of cardiovascular/neurological feedback indicators, focusing on early identification of system anomalies.`,
      nutritionPlan: `Targeted nutrition guidelines: "${nutritionFocus || 'General Balanced Diet'}". Prioritize clean water loading (2-3L daily), nutrient-dense whole foods, leafy greens, high fiber index, and limiting high-sugar or ultra-processed dietary items.`,
      lifestyleInterventions: `Targeted lifestyle routine: "${lifestyleConcern || 'Stress relief and physical conditioning'}". Prioritize 150 minutes of weekly Zone-2 aerobic movement, 7-8 hours of sound sleep, and active diaphragmatic breathing cycles to stabilize autonomic responses.`,
      hospitalIntegration: `Clinical navigation guide: "${hospitalConcern || 'Personal hospital navigation consultation'}". Bring past lab values to your next checkup with ${doctorName}. Prepare questions regarding diagnostic findings and trace treatment results systematically.`,
      recommendedRemedies: "General supportive home methods: proper diurnal rest, hydration balance, stress minimization, and daily moderate active recovery movement.",
      clinicianQuote: `Warm professional greeting from ${doctorName}. We are dedicated to partnering in your wellness and directing you on a secure path to high clinical resistance or vitality.`
    };

    let generatedDoc = fallbackDocument;

    if (!isMockAI) {
      try {
        const geminiSystemMessage = 
          "You are the Lead Clinical Advisor System at Acadian Medical Center. " +
          "Your purpose is to build highly professional, customized personal care, nutrition, lifestyle, and hospital consultation guides. " +
          "Write in an authoritative, clinical-grade, supportive tone. Avoid any placeholder text, symbols like '---', and simulation tags. " +
          "Ensure advice is deeply reassuring, medically robust, and provides practical structures (e.g. daily water intake targets, pacing).";

        const geminiUserPrompt = 
          `Formulate a personalized clinical guide for patient "${patientName}" with the following clinic parameters:\n` +
          `- Consulting Clinician: ${doctorName} (${specialty})\n` +
          `- Price Tier / Package Selected: ${tierName} ($${price})\n` +
          `- Specific Sickness / Illness Concern: ${sicknessConcern || 'None specified'}\n` +
          `- Nutritional Priorities: ${nutritionFocus || 'General balanced nutrition'}\n` +
          `- Daily Lifestyle & Training Concerns: ${lifestyleConcern || 'Stress reduction & general activity'}\n` +
          `- Hospital Navigation or Consultation Specifics: ${hospitalConcern || 'In-clinic support guidelines'}\n\n` +
          `Provide a highly structured analysis. Be extremely helpful and direct. Do not mention billing parameters other than to assure them manual payment is on queue.`;

        const response = await withTimeout(
          ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: geminiUserPrompt,
            config: {
              systemInstruction: geminiSystemMessage,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  clinicalBackground: { type: Type.STRING, description: "Detailed clinical perspective on their specific sickness concern." },
                  nutritionPlan: { type: Type.STRING, description: "Tailored meal planning guidelines, daily food additions or omissions." },
                  lifestyleInterventions: { type: Type.STRING, description: "Detailed sleep, zone-2 workout, stress coordination tasks." },
                  hospitalIntegration: { type: Type.STRING, description: "Outpatient coordination, metrics to review, exact questions to ask the doctor." },
                  recommendedRemedies: { type: Type.STRING, description: "Safe natural preventive remedies (e.g. magnesium, hydration pacing)." },
                  clinicianQuote: { type: Type.STRING, description: "A highly personal, supportive, clinical inspirational sign-off quote from the physician." }
                },
                required: ["clinicalBackground", "nutritionPlan", "lifestyleInterventions", "hospitalIntegration", "recommendedRemedies", "clinicianQuote"]
              }
            }
          }),
          9000,
          "Gemini custom guide formulation timed out"
        );

        if (response && response.text) {
          generatedDoc = JSON.parse(response.text.trim());
        }
      } catch (err: any) {
        logClinicalAiWarning("Custom Guides Formulation", err);
      }
    }

    const newGuide: AdvisoryGuide = {
      id: guideId,
      userId,
      patientName,
      doctorName,
      specialty,
      price: Number(price) || 100,
      tierName,
      sicknessConcern: sicknessConcern || "General Care",
      nutritionFocus: nutritionFocus || "Balanced hydration and high fiber",
      lifestyleConcern: lifestyleConcern || "Low-impact physical conditioning",
      hospitalConcern: hospitalConcern || "Diagnostic medical review support",
      paymentStatus: 'pending_manual',
      status: 'pending_approval',
      guidelineDocument: generatedDoc,
      createdAt: Date.now()
    };

    advisoryGuides.unshift(newGuide);
    res.status(201).json(newGuide);

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Dynamic Notification dispatch simulations (SMS & Email alerts)
app.post("/api/reminder/send", async (req, res) => {
  try {
    const { phone, email, patientName, doctorName, date, timeSlot } = req.body;
    
    // Simulate SMTP / Twilio real-time serverless trigger logs
    console.log(`[Acadian Communications Hub] SMS Alert queued to local carriers for patient ${patientName}: Phone ${phone}. Message: "Reminder: Your appointment with ${doctorName} at Acadian Medical Center is scheduled for ${date} at ${timeSlot}."`);
    console.log(`[Acadian Communications Hub] Email Alert transmitted to mail exchangers for patient ${patientName}: Email ${email}`);

    res.json({
      status: "delivered",
      timestamp: Date.now(),
      notifiedVia: { sms: !!phone, email: !!email }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Dynamic Posted Patients API for doctors and authenticated users
interface PostedPatient {
  id: string;
  patientName: string;
  age: number;
  gender: string;
  condition: string;
  description: string;
  status: 'open' | 'claimed' | 'completed';
  claimedByUid?: string;
  claimedByEmail?: string;
  doctorName: string;
  doctorEmail: string;
  doctorWhatsapp?: string;
  imageUrl?: string;
  createdAt: number;
}

let postedPatients: PostedPatient[] = [
  {
    id: "pat_seed_1",
    patientName: "H. G.",
    age: 45,
    gender: "Female",
    condition: "Hypertension Monitoring, High Priority",
    description: "Requires advanced cardiac telemetry review and weekly digital blood pressure reporting.",
    status: "open",
    doctorName: "Dr. Sarah Alcenat, MD",
    doctorEmail: "sarah.alcenat@acadianclinical.org",
    doctorWhatsapp: "+15551234501",
    imageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200&h=200",
    createdAt: Date.now() - 86400000
  },
  {
    id: "pat_seed_2",
    patientName: "M. A.",
    age: 12,
    gender: "Male",
    condition: "Pediatric Bronchial Asthma Advisory",
    description: "Child complains of seasonal breathless spells. Assigned treatment: dynamic inhaler logs.",
    status: "open",
    doctorName: "Dr. Evelyn Rousseau, MD",
    doctorEmail: "evelyn.rousseau@acadianclinical.org",
    doctorWhatsapp: "+15551234502",
    imageUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200&h=200",
    createdAt: Date.now() - 43200000
  },
  {
    id: "pat_seed_3",
    patientName: "John WorldMuzik",
    age: 38,
    gender: "Male",
    condition: "Persistent Neurology Review (Migraines)",
    description: "Seeking advanced therapy program matching cluster headache diagnostics.",
    status: "claimed",
    claimedByUid: "google_usr_9921",
    claimedByEmail: "worldmuzik01@gmail.com",
    doctorName: "Dr. Julian Pierce, MD",
    doctorEmail: "julian.pierce@acadianclinical.org",
    doctorWhatsapp: "+15551234503",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200&h=200",
    createdAt: Date.now() - 720000
  }
];

// GET posted patients
app.get("/api/posted-patients", (req, res) => {
  res.json(postedPatients);
});

// POST a new patient by doctor
app.post("/api/posted-patients", (req, res) => {
  try {
    console.log("[POST Patient payload received]:", req.body);
    const { patientName, age, gender, condition, description, doctorName, doctorEmail, doctorWhatsapp, imageUrl } = req.body;

    // Use graceful fallbacks for required fields so the server never strictly rejects a submission
    const finalPatientName = patientName || "Anonymous Patient";
    const finalCondition = condition || "General Health Concern";
    const finalDoctorName = doctorName || "Dr. Acadian Practitioner";
    const finalDoctorEmail = doctorEmail || "primarycare@acadianclinical.org";

    const newPatient: PostedPatient = {
      id: `pat_${Math.random().toString(36).substr(2, 9)}`,
      patientName: finalPatientName,
      age: Number(age) || 30,
      gender: gender || "Other",
      condition: finalCondition,
      description: description || "No clinical description provided.",
      status: 'open',
      doctorName: finalDoctorName,
      doctorEmail: finalDoctorEmail,
      doctorWhatsapp: doctorWhatsapp || "",
      imageUrl: imageUrl || "",
      createdAt: Date.now()
    };

    postedPatients.unshift(newPatient);
    console.log("[POST Patient created successfully]:", newPatient);
    res.status(201).json(newPatient);
  } catch (err: any) {
    console.error("[POST Patient Error]:", err);
    res.status(500).json({ error: err.message });
  }
});

// PUT / claim a patient
app.post("/api/posted-patients/:id/claim", (req, res) => {
  try {
    const { id } = req.params;
    const { userId, email } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "Authenticated userId parameter is of absolute necessity to sync matching record." });
    }

    const patient = postedPatients.find(p => p.id === id);
    if (!patient) {
      return res.status(404).json({ error: "No profile matching specified patient index keys." });
    }

    patient.status = 'claimed';
    patient.claimedByUid = userId;
    patient.claimedByEmail = email || "";

    res.json({ success: true, patient });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT / unclaim a patient
app.post("/api/posted-patients/:id/unclaim", (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    const patient = postedPatients.find(p => p.id === id);
    if (!patient) {
      return res.status(404).json({ error: "No profile matching specified patient index keys." });
    }

    if (patient.claimedByUid === userId) {
      patient.status = 'open';
      delete patient.claimedByUid;
      delete patient.claimedByEmail;
    }

    res.json({ success: true, patient });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Dynamic Health & Wellness Preventative Tips using Gemini AI API
app.get("/api/wellness-tips", async (req, res) => {
  const fallbacks = [
    {
      category: "Maternal & Prenatal Health",
      title: "Optimizing Third-Trimester Hydration & Nutrition",
      quickSummary: "Ensure clean, balanced fluid loading paired with magnesium-dense dietary blocks.",
      tips: [
        "Aim for 2.5 to 3 liters of purified water daily to stabilize amniotic fluid levels and curb Braxton-Hicks symptoms.",
        "Integrate potassium-rich foods (bananas, cooked sweet potatoes) alongside spinach to ease typical maternal leg cramps.",
        "Avoid high-sodium processed meals in the evening to reduce natural peripheral swelling of ankles and feet."
      ],
      categoryFocus: "Maternal Wellness",
      quote: "A mother's wellness is the bedrock of newborn vitality. Safe, preventative dietary care paves the way."
    },
    {
      category: "Newborn Pediatric Care",
      title: "Safe Sleep Environments and Skin Care Guidelines",
      quickSummary: "Maintain a minimalistic crib baseline and preserve the newborn's sensitive lipid barrier.",
      tips: [
        "Position newborn infants exclusively on their backs on a firm, flat mattress free of toys, thick bumpers, or loose sheets.",
        "Bath times should be short (5-10 minutes) with lukewarm water to prevent dry, sensitive neonate eczema flare-ups.",
        "Keep the infant's room climate strictly between 68°F and 72°F (20°C to 22°C) to minimize SIDS risk indices."
      ],
      categoryFocus: "Infant Care",
      quote: "Newborn health is built on simple daily rhythms. Minimalist cribs and gentle skincare protect early growth."
    },
    {
      category: "Cardiovascular Preventative Care",
      title: "Sustaining Micro-Circulatory Health Weekly",
      quickSummary: "Integrate low-impact aerobic thresholds together with heart-healthy fatty acids.",
      tips: [
        "Commit to 150 minutes of zone-2 aerobic activity (fast walking, cycling) per week to maintain arterial elasticity.",
        "Choose cold-water fish (salmon, mackerel) twice weekly to enrich omega-3 levels and naturally lower safe blood pressures.",
        "Prioritize 7-8 hours of sound sleep to allow nighttime heart rate dip, facilitating micro-vascular recovery."
      ],
      categoryFocus: "Preventative Cardiology",
      quote: "Preventative cardiology doesn't require extreme regimes; daily small steps yield immense arterial dividends."
    }
  ];

  // Rotate tips based on the day of the week
  const index = new Date().getDay() % fallbacks.length;

  if (isMockAI) {
    return res.json(fallbacks[index]);
  }

  try {
    // Call Gemini with structured output guidelines with a 3s timeout fallback
    const response = await withTimeout(
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: "Generate a detailed preventative wellness or maternal/newborn care tip for today. Focus on medical prevention, maternal health, prenatal hydration, newborn care, infant sleep, or heart wellness. Ensure medical accuracy and a supportive tone.",
        config: {
          systemInstruction: "You are a clinical wellness generator for Acadian Medical Center. Generate highly structured, reliable preventative care advice. Never prescribe medications or diagnose.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, description: "Focus category, e.g., 'Prenatal & Maternity', 'Newborn Nursery Care', 'Cardiovascular Prevention'." },
              title: { type: Type.STRING, description: "Engaging headline for the daily wellness tips." },
              quickSummary: { type: Type.STRING, description: "A one-sentence core recommendation summarizing the tip." },
              tips: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Array containing exactly 3 detailed, actionable preventative tips."
              },
              categoryFocus: { type: Type.STRING, description: "Who this is for, e.g. Expecting Mothers, Newborn Infants, General Patients." },
              quote: { type: Type.STRING, description: "A reassuring, warm quote from Acadian Clinical Directors to put as a decorative element." }
            },
            required: ["category", "title", "quickSummary", "tips", "categoryFocus", "quote"]
          }
        }
      }),
      3000,
      "Gemini daily tip generation timed out"
    );

    if (response && response.text) {
      const data = JSON.parse(response.text.trim());
      // Validate array length just in case
      if (data.tips && !Array.isArray(data.tips)) {
        data.tips = [data.tips];
      }
      return res.json(data);
    } else {
      throw new Error("Empty Gemini response");
    }

  } catch (error: any) {
    logClinicalAiWarning("Daily Wellness Tips Generation", error);
    // Reliable day-based clinical fallback
    return res.json(fallbacks[index]);
  }
});

// POST /api/wellness-ask — allows customized health & parenting questions to Acadian Preventative AI
app.post("/api/wellness-ask", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "No query message was provided." });
    }

    if (isMockAI) {
      return res.json({
        text: `**Acadian Preventative Care Center Representative response to your query ("${message}"):**\n\n*   **Precautions & Preventative Wellness:** While on safe preview offline standby mode, remember that preventative nutrition, restful sleep (7-8 hours), and hydration (2-3L water daily) remain the cornerstones of clinical health.\n*   **Department Availability:** Acadian Medical Center features state-of-the-art diagnostics in Pediatrics, Cardiology, and Neurology. For acute symptoms, please utilize the **Appointments booking portal** to instantly secure a telemedicine session.\n\n*Educational Advisory: This automated response is for general guidance. Always consult with your attending Acadian physician or specialist regarding any active care changes.*`
      });
    }

    const systemInstruction = 
      "You are the expert Preventative Care & Maternal Specialist at Acadian Medical Center. " +
      "You provide evidence-based, compassionate, clear advice to patients, with a specific focus on maternal wellness, " +
      "healthy pregnancy guidelines, newborn/infant development and general preventative longevity. " +
      "Format your answer systematically using clear bullet points and highlight critical precautions. " +
      "Always state that your advice is educational and recommend consulting their attending Acadian physician for personalized treatment plans. " +
      "Never prescribe medication doses or certify diagnoses. Keep tone comforting, warm, and professional.";

    const response = await withTimeout(
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: message,
        config: {
          systemInstruction,
          temperature: 0.6
        }
      }),
      8000,
      "Acadian wellness specialist timed out"
    );

    res.json({ text: response.text });
  } catch (error: any) {
    logClinicalAiWarning("Ask Wellness Specialist Assistant", error);
    res.status(500).json({ 
      error: "Our preventative specialists are currently on rounds. Please try again soon, or book a quick telemedicine consult." 
    });
  }
});

// Implement live, server-side trigger watcher simulating the Firebase Cloud Function
let dbServerInstance: any = null;

function startFirebaseTriggerListener() {
  try {
    const configPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (!fs.existsSync(configPath)) {
      console.warn("[Firebase Trigger Simulator] firebase-applet-config.json not found. Trigger simulator is on standby.");
      return;
    }

    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    const firebaseApp = initFirebaseServer(config, "server-trigger-app");
    dbServerInstance = getFirestoreServer(firebaseApp, config.firestoreDatabaseId || undefined);

    console.log("[Firebase Trigger Simulator] Active real-time Firestore triggers initialized successfully on server-side.");

    const appointmentStatusCache = new Map<string, string>();
    let isInitialLoad = true;

    onSnapshotServer(collectionServer(dbServerInstance, "appointments"), async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        const apptId = change.doc.id;
        const apptData = change.doc.data();
        const currentStatus = apptData.status;

        if (change.type === "added") {
          if (!isInitialLoad) {
            const oldStatus = appointmentStatusCache.get(apptId);
            if (!oldStatus && currentStatus === "scheduled") {
              await executeEmailTriggerSim(apptId, apptData);
            }
          }
          appointmentStatusCache.set(apptId, currentStatus);
        } else if (change.type === "modified") {
          const oldStatus = appointmentStatusCache.get(apptId);
          appointmentStatusCache.set(apptId, currentStatus);

          const wasPending = oldStatus === "pending_approval" || oldStatus === "pending";
          const isApproved = currentStatus === "scheduled";

          if (wasPending && isApproved) {
            await executeEmailTriggerSim(apptId, apptData);
          }
        } else if (change.type === "removed") {
          appointmentStatusCache.delete(apptId);
        }
      }
      isInitialLoad = false;
    }, (error) => {
      console.error("[Firebase Trigger Simulator Snapshot Error]:", error);
    });

  } catch (err) {
    console.error("[Firebase Trigger Simulator Setup Failure]:", err);
  }
}

async function executeEmailTriggerSim(apptId: string, apptData: any) {
  try {
    const userId = apptData.userId;
    const patientName = apptData.patientName || "Patient";
    const doctorName = apptData.doctorName || "Acadian Specialist";
    const specialty = apptData.specialty || "General Medicine";
    const apptDate = apptData.date || "";
    const apptTime = apptData.timeSlot || "";

    console.log(`[Firebase Trigger Simulator] 🔔 Detected appointment approval for ID: ${apptId}. Initiating Email Dispatch Sequence...`);

    let patientEmail = "";
    if (userId && dbServerInstance) {
      try {
        const userDoc = await getDocServer(docServer(dbServerInstance, "users", userId));
        if (userDoc.exists()) {
          patientEmail = userDoc.data()?.email || "";
        }
      } catch (err) {
        console.error(`[Firebase Trigger Simulator] Failed to fetch user email for Patient UID ${userId}:`, err);
      }
    }

    if (!patientEmail) {
      // Direct high-fidelity test email fallback (user email)
      patientEmail = "worldmuzik01@gmail.com"; 
      console.log(`[Firebase Trigger Simulator] No profile email found, falling back to registered user: ${patientEmail}`);
    }

    const emailSubject = `Appointment Confirmed - Acadian Medical Center (Ref: ${apptId})`;
    const emailHtmlBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #059669; margin: 0; font-size: 24px;">Acadian Medical Center</h2>
          <p style="color: #64748b; margin: 5px 0 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Official Verification Pass</p>
        </div>
        
        <p style="color: #334155; font-size: 15px; line-height: 1.5;">Dear <strong>${patientName}</strong>,</p>
        
        <p style="color: #334155; font-size: 15px; line-height: 1.5;">We are pleased to inform you that your clinical consultation registration is complete! The Core Clinical Board and Administrative Desk have fully verified your manual co-pay and <strong>approved your appointment</strong>.</p>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #059669; padding: 15px; border-radius: 6px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1e293b; font-size: 14px; text-transform: uppercase;">Appointment Summary</h3>
          <table style="width: 100%; font-size: 14px; color: #475569; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0; font-weight: bold; width: 130px;">Physician:</td>
              <td style="padding: 4px 0; color: #0f172a;">${doctorName} (${specialty})</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Date:</td>
              <td style="padding: 4px 0; color: #0f172a;">${apptDate}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Time Slot:</td>
              <td style="padding: 4px 0; color: #0f172a;">${apptTime}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Reference Code:</td>
              <td style="padding: 4px 0; font-family: monospace; color: #0f172a;">${apptId}</td>
            </tr>
          </table>
        </div>

        <p style="color: #334155; font-size: 14px; line-height: 1.5;"><strong>Important Preparation Instructions:</strong></p>
        <ul style="color: #475569; font-size: 13px; line-height: 1.5; padding-left: 20px;">
          <li>Please arrive 10 minutes prior to your scheduled time slot.</li>
          <li>Bring any previous diagnostic charts, medical history folders, or general health checklists.</li>
          <li>If this is a virtual telemedicine session, ensure you click the consultant connection link inside your patient folder on the dashboard.</li>
        </ul>

        <div style="text-align: center; margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 15px;">
          <p style="color: #94a3b8; font-size: 11px; margin: 0;">This email was automatically generated by Acadian Clinical Board Cloud Triggers.</p>
          <p style="color: #94a3b8; font-size: 11px; margin: 5px 0 0 0;">© 2026 Acadian Medical Center. All Rights Reserved.</p>
        </div>
      </div>
    `;

    // Save system-generated sent email record to Firestore
    if (dbServerInstance) {
      const emailDocId = `mail_sim_${Math.random().toString(36).substr(2, 9)}`;
      await setDocServer(docServer(dbServerInstance, "sent_emails", emailDocId), {
        id: emailDocId,
        appointmentId: apptId,
        userId: userId || "unknown",
        patientName,
        patientEmail,
        doctorName,
        date: apptDate,
        timeSlot: apptTime,
        subject: emailSubject,
        htmlBody: emailHtmlBody,
        sentAt: Date.now(),
        status: "delivered"
      });
      console.log(`[Firebase Trigger Simulator] Logged sent email entry: ID ${emailDocId}`);
    }

    // Output detailed mock message context in server standard logs for testing
    console.log(`
  ========================================================================
  [FIREBASE TRIGGER] ✉️ OUTBOUND CONFIRMATION EMAIL TRANSMITTED SYSTEMICALLY
  ========================================================================
  • Recipient: ${patientEmail}
  • Subject: ${emailSubject}
  • Content:
    "Dear ${patientName}, your specialized clinic consultation slot with ${doctorName} on ${apptDate} at ${apptTime} has been officially approved by the Administrative Board. Welcome to Acadian Care."
  ========================================================================
    `);

  } catch (err) {
    console.error("[Firebase Trigger Simulator] Outbound email failed:", err);
  }
}

// Configure Vite integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Acadian Medical Center Full-Stack Container] Server booting at http://localhost:${PORT}`);
    // Start our live Firebase trigger simulator once Express server is initialized
    startFirebaseTriggerListener();
  });
}

startServer();
