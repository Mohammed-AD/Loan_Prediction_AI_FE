import React, { useState, useEffect } from 'react';
import { predictLoan } from '../services/api';

// ─── Loan type config ──────────────────────────────────────────────────────
const LOAN_TYPE_CONFIG = {
  'Home Loan': {
    icon: '🏠',
    iconBg: '#E3F2FD',
    subtitle: 'Property & Housing',
    terms: [
      { label: '30 Years', value: '360' },
      { label: '25 Years', value: '300' },
      { label: '20 Years', value: '240' },
      { label: '15 Years', value: '180' },
      { label: '10 Years', value: '120' },
      { label: '5 Years',  value: '60'  },
    ],
    showPropertyArea: true,
  },
  'Personal Loan': {
    icon: '💼',
    iconBg: '#EDE7F6',
    subtitle: 'Multi-purpose Use',
    terms: [
      { label: '5 Years', value: '60' },
      { label: '3 Years', value: '36' },
      { label: '2 Years', value: '24' },
      { label: '1 Year',  value: '12' },
    ],
    showPropertyArea: false,
  },
  'Business Loan': {
    icon: '🏢',
    iconBg: '#FFF8E1',
    subtitle: 'Grow Your Business',
    terms: [
      { label: '10 Years', value: '120' },
      { label: '7 Years',  value: '84'  },
      { label: '5 Years',  value: '60'  },
      { label: '3 Years',  value: '36'  },
      { label: '2 Years',  value: '24'  },
    ],
    showPropertyArea: false,
  },
  'Car Loan': {
    icon: '🚗',
    iconBg: '#E8F5E9',
    subtitle: 'New or Pre-owned',
    terms: [
      { label: '7 Years', value: '84' },
      { label: '5 Years', value: '60' },
      { label: '3 Years', value: '36' },
      { label: '2 Years', value: '24' },
      { label: '1 Year',  value: '12' },
    ],
    showPropertyArea: false,
  },
  'Care Loan': {
    icon: '🏥',
    iconBg: '#FCE4EC',
    subtitle: 'Medical & Healthcare',
    terms: [
      { label: '5 Years', value: '60' },
      { label: '3 Years', value: '36' },
      { label: '2 Years', value: '24' },
      { label: '1 Year',  value: '12' },
    ],
    showPropertyArea: false,
  },
};

const LOAN_TYPES = Object.keys(LOAN_TYPE_CONFIG);

// ─── Initial form state ────────────────────────────────────────────────────
const INITIAL_FORM = {
  // ── Personal (Basic) ─────────────────────────────────────────────────────
  fullName:          '',
  gender:            '',
  maritalStatus:     '',
  dependents:        '0',
  education:         '',
  selfEmployed:      '',
  // ── Common loan fields ───────────────────────────────────────────────────
  loanType:          '',
  loanAmount:        '',
  applicantIncome:   '',
  coapplicantIncome: '',
  loanTerm:          '',
  creditHistory:     '',
  propertyArea:      '',
  // ── Home Loan specific ───────────────────────────────────────────────────
  propertyValue:     '',
  propertyType:      '',
  downPaymentPct:    '',
  // ── Personal Loan specific ───────────────────────────────────────────────
  personalLoanPurpose: '',
  existingEmi:       '',
  // ── Business Loan specific ───────────────────────────────────────────────
  businessType:      '',
  businessAge:       '',
  annualRevenue:     '',
  // ── Car Loan specific ────────────────────────────────────────────────────
  vehicleCondition:  '',
  vehicleCategory:   '',
  vehiclePrice:      '',
  carDownPayment:    '',
  // ── Care Loan specific ───────────────────────────────────────────────────
  treatmentType:     '',
  hospitalName:      '',
  estimatedCost:     '',
  insuranceCoverage: '',
};

// Base required fields (always)
const BASE_REQUIRED = [
  { key: 'fullName',        label: 'Full Name' },
  { key: 'gender',          label: 'Gender' },
  { key: 'maritalStatus',   label: 'Marital Status' },
  { key: 'selfEmployed',    label: 'Employment Type' },
  { key: 'loanType',        label: 'Loan Type' },
  { key: 'loanAmount',      label: 'Loan Amount' },
  { key: 'applicantIncome', label: 'Monthly Income' },
  { key: 'loanTerm',        label: 'Loan Duration' },
  { key: 'creditHistory',   label: 'Credit History' },
];

// Required fields per loan type (specific section)
const LOAN_TYPE_REQUIRED = {
  'Home Loan':     [{ key: 'propertyValue', label: 'Property Value' }, { key: 'propertyArea', label: 'Property Area' }],
  'Personal Loan': [{ key: 'personalLoanPurpose', label: 'Loan Purpose' }],
  'Business Loan': [{ key: 'businessType', label: 'Business Type' }, { key: 'businessAge', label: 'Business Age' }, { key: 'annualRevenue', label: 'Annual Revenue' }],
  'Car Loan':      [{ key: 'vehicleCondition', label: 'Vehicle Condition' }, { key: 'vehiclePrice', label: 'Vehicle Price' }],
  'Care Loan':     [{ key: 'treatmentType', label: 'Treatment Type' }, { key: 'estimatedCost', label: 'Estimated Treatment Cost' }],
};

const STORAGE_KEY_FORM   = 'loanai_form_data';
const STORAGE_KEY_RESULT = 'loanai_form_result';

const loadSavedForm   = () => { try { const r = localStorage.getItem(STORAGE_KEY_FORM);   return r ? { ...INITIAL_FORM, ...JSON.parse(r) } : INITIAL_FORM; } catch { return INITIAL_FORM; } };
const loadSavedResult = () => { try { const r = localStorage.getItem(STORAGE_KEY_RESULT); return r ? JSON.parse(r) : null;                                   } catch { return null; } };

export default function LoanForm({ setShapData, setLastResult, onGoToDashboard, presetCreditHistory, presetCreditScore, onConsumePreset }) {
  const [form, setForm]                   = useState(loadSavedForm);
  const [result, setResult]               = useState(loadSavedResult);
  const [loading, setLoading]             = useState(false);
  const [showPopup, setShowPopup]         = useState(false);
  const [missingFields, setMissingFields] = useState([]);
  const [showCreditHelp, setShowCreditHelp] = useState(false);
  const [apiError, setApiError]           = useState('');
  const [appliedScoreBanner, setAppliedScoreBanner] = useState(null);

  const currentConfig = LOAN_TYPE_CONFIG[form.loanType] || null;

  // ── Persist form ──────────────────────────────────────────────────────────
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY_FORM, JSON.stringify(form)); } catch {} }, [form]);
  useEffect(() => { try { if (result) localStorage.setItem(STORAGE_KEY_RESULT, JSON.stringify(result)); else localStorage.removeItem(STORAGE_KEY_RESULT); } catch {} }, [result]);

  // ── Pre-fill credit history from Credit Score page ────────────────────────
  useEffect(() => {
    if (presetCreditHistory === 0 || presetCreditHistory === 1) {
      setForm(f => ({ ...f, creditHistory: String(presetCreditHistory) }));
      setAppliedScoreBanner(presetCreditScore);
      onConsumePreset && onConsumePreset();
    }
  }, [presetCreditHistory, presetCreditScore, onConsumePreset]);

  // ── When loan type changes, clear previous specific fields & reset term ───
  const handleLoanTypeChange = (selected) => {
  const lt = selected.value;

  setForm(f => ({
    ...f,
    loanType: lt,
    loanTerm: "",

    propertyValue: "",
    propertyType: "",
    downPaymentPct: "",

    personalLoanPurpose: "",
    existingEmi: "",

    businessType: "",
    businessAge: "",
    annualRevenue: "",

    vehicleCondition: "",
    vehicleCategory: "",
    vehiclePrice: "",
    carDownPayment: "",

    treatmentType: "",
    hospitalName: "",
    estimatedCost: "",
    insuranceCoverage: "",

    propertyArea: lt === "Home Loan" ? f.propertyArea : "",
  }));
};

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validateForm = () => {
    const allRequired = [
      ...BASE_REQUIRED,
      ...(LOAN_TYPE_REQUIRED[form.loanType] || []),
    ];
    return allRequired.filter(f => !form[f.key]);
  };

  // ── Build loan_specific_data payload ─────────────────────────────────────
  const buildSpecificData = () => {
    switch (form.loanType) {
      case 'Home Loan':
        return {
          property_value:    parseFloat(form.propertyValue) || null,
          property_type:     form.propertyType || null,
          down_payment_pct:  parseFloat(form.downPaymentPct) || null,
        };
      case 'Personal Loan':
        return {
          purpose:       form.personalLoanPurpose || null,
          existing_emi:  parseFloat(form.existingEmi) || 0,
        };
      case 'Business Loan':
        return {
          business_type:   form.businessType || null,
          business_age:    parseFloat(form.businessAge) || null,
          annual_revenue:  parseFloat(form.annualRevenue) || null,
        };
      case 'Car Loan':
        return {
          vehicle_condition: form.vehicleCondition || null,
          vehicle_category:  form.vehicleCategory  || null,
          vehicle_price:     parseFloat(form.vehiclePrice)    || null,
          down_payment:      parseFloat(form.carDownPayment)  || null,
        };
      case 'Care Loan':
        return {
          treatment_type:     form.treatmentType    || null,
          hospital_name:      form.hospitalName     || null,
          estimated_cost:     parseFloat(form.estimatedCost)     || null,
          insurance_coverage: parseFloat(form.insuranceCoverage) || 0,
        };
      default:
        return null;
    }
  };

  const handleSubmit = async () => {
    const missing = validateForm();
    if (missing.length > 0) { setMissingFields(missing); setShowPopup(true); return; }

    setLoading(true);
    setResult(null);
    setApiError('');

    // For non-Home loans, property area is Urban by default (ML model still needs it)
    const propUrban     = currentConfig?.showPropertyArea ? (form.propertyArea === 'Urban' ? 1 : 0) : 1;
    const propSemiurban = currentConfig?.showPropertyArea ? (form.propertyArea === 'Semiurban' ? 1 : 0) : 0;

    try {
      const res = await predictLoan({
        loan_type:               form.loanType,
        gender:                  form.gender === 'Male' ? 1 : 0,
        married:                 form.maritalStatus === 'Married' ? 1 : 0,
        dependents:              parseInt(form.dependents) || 0,
        education:               form.education === 'Graduate' ? 1 : 0,
        self_employed:           form.selfEmployed === 'Yes' ? 1 : 0,
        applicant_income:        parseFloat(form.applicantIncome),
        coapplicant_income:      parseFloat(form.coapplicantIncome) || 0,
        loan_amount:             parseFloat(form.loanAmount) / 1000,
        loan_amount_term:        parseFloat(form.loanTerm),
        credit_history:          parseFloat(form.creditHistory),
        property_area_urban:     propUrban,
        property_area_semiurban: propSemiurban,
        loan_specific_data:      buildSpecificData(),
      });

      const data = res.data;
      const fullResult = {
        approved:    data.prediction === 1,
        confidence:  data.confidence,
        refId:       data.ref_id,
        decision:    data.decision,
        modelUsed:   data.model_used,
        probability: data.probability,
        shapValues:  data.shap_values,
        limeSummary: data.lime_summary,
        loanType:    form.loanType,
        loanAmount:  form.loanAmount,
        income:      form.applicantIncome,
      };

      setResult(fullResult);
      setShapData(data.shap_values);
      setLastResult(fullResult);

    } catch (err) {
      setApiError(
        err.response?.data?.detail ||
        'Could not connect to backend. Make sure the API is running on port 8000.'
      );
    }
    setLoading(false);
  };

  const handleClear = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    setApiError('');
    try { localStorage.removeItem(STORAGE_KEY_FORM); localStorage.removeItem(STORAGE_KEY_RESULT); } catch {}
  };

  // ── Loan-type specific section renderers ──────────────────────────────────

  const renderHomeLoanFields = () => (
    <div className="loan-specific-section">
      <div className="specific-section-title">🏠 Home Loan Details</div>
      <div className="form-grid">

        <div className="form-field">
          <label className="form-label">Property Value (₹) <span className="required">*</span></label>
          <input className="form-input" name="propertyValue" value={form.propertyValue} onChange={handleChange} placeholder="e.g. 5000000" />
        </div>

        <div className="form-field">
          <label className="form-label">Property Type</label>
          <select className="form-select" name="propertyType" value={form.propertyType} onChange={handleChange}>
            <option value="">Select</option>
            <option>Apartment</option>
            <option>Independent House</option>
            <option>Villa</option>
            <option>Plot</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Down Payment (%)</label>
          <input className="form-input" name="downPaymentPct" value={form.downPaymentPct} onChange={handleChange} placeholder="e.g. 20" />
        </div>

        <div className="form-field">
          <label className="form-label">Property Area <span className="required">*</span></label>
          <select className="form-select" name="propertyArea" value={form.propertyArea} onChange={handleChange}>
            <option value="">Select</option>
            <option>Urban</option>
            <option>Semiurban</option>
            <option>Rural</option>
          </select>
        </div>

      </div>
    </div>
  );

  const renderPersonalLoanFields = () => (
    <div className="loan-specific-section">
      <div className="specific-section-title">👤 Personal Loan Details</div>
      <div className="form-grid">

        <div className="form-field">
          <label className="form-label">Loan Purpose <span className="required">*</span></label>
          <select className="form-select" name="personalLoanPurpose" value={form.personalLoanPurpose} onChange={handleChange}>
            <option value="">Select</option>
            <option>Medical Expenses</option>
            <option>Travel</option>
            <option>Education</option>
            <option>Wedding</option>
            <option>Debt Consolidation</option>
            <option>Home Renovation</option>
            <option>Other</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Existing Monthly EMI (₹)</label>
          <input className="form-input" name="existingEmi" value={form.existingEmi} onChange={handleChange} placeholder="0 if none" />
        </div>

      </div>
    </div>
  );

  const renderBusinessLoanFields = () => (
    <div className="loan-specific-section">
      <div className="specific-section-title">🏢 Business Loan Details</div>
      <div className="form-grid">

        <div className="form-field">
          <label className="form-label">Business Type <span className="required">*</span></label>
          <select className="form-select" name="businessType" value={form.businessType} onChange={handleChange}>
            <option value="">Select</option>
            <option>Retail</option>
            <option>Manufacturing</option>
            <option>Service</option>
            <option>Technology</option>
            <option>Food & Beverage</option>
            <option>Healthcare</option>
            <option>Other</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Business Age (Years) <span className="required">*</span></label>
          <select className="form-select" name="businessAge" value={form.businessAge} onChange={handleChange}>
            <option value="">Select</option>
            <option value="0.5">Less than 1 year</option>
            <option value="1">1 Year</option>
            <option value="2">2 Years</option>
            <option value="3">3 Years</option>
            <option value="5">5 Years</option>
            <option value="7">7+ Years</option>
            <option value="10">10+ Years</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Annual Business Revenue (₹) <span className="required">*</span></label>
          <input className="form-input" name="annualRevenue" value={form.annualRevenue} onChange={handleChange} placeholder="e.g. 1200000" />
        </div>

      </div>
    </div>
  );

  const renderCarLoanFields = () => (
    <div className="loan-specific-section">
      <div className="specific-section-title">🚗 Car Loan Details</div>
      <div className="form-grid">

        <div className="form-field">
          <label className="form-label">Vehicle Condition <span className="required">*</span></label>
          <select className="form-select" name="vehicleCondition" value={form.vehicleCondition} onChange={handleChange}>
            <option value="">Select</option>
            <option>New</option>
            <option>Used (Pre-owned)</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Vehicle Category</label>
          <select className="form-select" name="vehicleCategory" value={form.vehicleCategory} onChange={handleChange}>
            <option value="">Select</option>
            <option>Hatchback</option>
            <option>Sedan</option>
            <option>SUV / MUV</option>
            <option>Luxury</option>
            <option>Electric Vehicle</option>
            <option>Two-Wheeler</option>
            <option>Commercial Vehicle</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Vehicle Price (₹) <span className="required">*</span></label>
          <input className="form-input" name="vehiclePrice" value={form.vehiclePrice} onChange={handleChange} placeholder="e.g. 800000" />
        </div>

        <div className="form-field">
          <label className="form-label">Down Payment (₹)</label>
          <input className="form-input" name="carDownPayment" value={form.carDownPayment} onChange={handleChange} placeholder="e.g. 150000" />
        </div>

      </div>
    </div>
  );

  const renderCareLoanFields = () => (
    <div className="loan-specific-section">
      <div className="specific-section-title">🏥 Care Loan Details</div>
      <div className="form-grid">

        <div className="form-field">
          <label className="form-label">Treatment Type <span className="required">*</span></label>
          <select className="form-select" name="treatmentType" value={form.treatmentType} onChange={handleChange}>
            <option value="">Select</option>
            <option>Surgery</option>
            <option>Cancer Treatment</option>
            <option>Dental Treatment</option>
            <option>Eye Treatment / Surgery</option>
            <option>Fertility Treatment / IVF</option>
            <option>Organ Transplant</option>
            <option>Orthopaedic Treatment</option>
            <option>Psychiatric / Mental Health</option>
            <option>Other Medical</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label">Hospital / Clinic Name</label>
          <input className="form-input" name="hospitalName" value={form.hospitalName} onChange={handleChange} placeholder="e.g. Apollo Hospital, Nashik" />
        </div>

        <div className="form-field">
          <label className="form-label">Estimated Treatment Cost (₹) <span className="required">*</span></label>
          <input className="form-input" name="estimatedCost" value={form.estimatedCost} onChange={handleChange} placeholder="e.g. 200000" />
        </div>

        <div className="form-field">
          <label className="form-label">Insurance Coverage (₹)</label>
          <input className="form-input" name="insuranceCoverage" value={form.insuranceCoverage} onChange={handleChange} placeholder="0 if not insured" />
        </div>

      </div>
    </div>
  );

  const renderLoanSpecificSection = () => {
    switch (form.loanType) {
      case 'Home Loan':     return renderHomeLoanFields();
      case 'Personal Loan': return renderPersonalLoanFields();
      case 'Business Loan': return renderBusinessLoanFields();
      case 'Car Loan':      return renderCarLoanFields();
      case 'Care Loan':     return renderCareLoanFields();
      default:              return null;
    }
  };

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="form-container">

      {/* ── Personal Info ── */}
      <div className="card">
        <div className="card-title">Personal Information</div>
        <div className="form-grid">

          <div className="form-field">
            <label className="form-label">Full Name <span className="required">*</span></label>
            <input className="form-input" name="fullName" value={form.fullName} onChange={handleChange} placeholder="Enter full name" />
          </div>

          <div className="form-field">
            <label className="form-label">Gender <span className="required">*</span></label>
            <select className="form-select" name="gender" value={form.gender} onChange={handleChange}>
              <option value="">Select</option>
              <option>Male</option><option>Female</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Marital Status <span className="required">*</span></label>
            <select className="form-select" name="maritalStatus" value={form.maritalStatus} onChange={handleChange}>
              <option value="">Select</option>
              <option>Married</option><option>Single</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Dependents</label>
            <select className="form-select" name="dependents" value={form.dependents} onChange={handleChange}>
              <option value="0">0</option><option value="1">1</option>
              <option value="2">2</option><option value="3">3+</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Education</label>
            <select className="form-select" name="education" value={form.education} onChange={handleChange}>
              <option value="">Select</option>
              <option>Graduate</option><option>Not Graduate</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Employment Type <span className="required">*</span></label>
            <select className="form-select" name="selfEmployed" value={form.selfEmployed} onChange={handleChange}>
              <option value="">Select</option>
              <option value="No">Salaried</option><option value="Yes">Self-employed</option>
            </select>
          </div>

        </div>
      </div>

      {/* ── Loan Selection ── */}
      <div className="card">
        <div className="card-title">Loan Details</div>
        <div className="form-grid" style={{ marginBottom: form.loanType ? 0 : undefined }}>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Loan Type <span className="required">*</span></label>
            <select
              className="form-select"
              value={form.loanType}
              onChange={(e) => handleLoanTypeChange({ value: e.target.value })}
            >
              <option value="">Select Loan Type</option>
              {LOAN_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {`${LOAN_TYPE_CONFIG[lt].icon} ${lt}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Loan-type specific section (conditional) ── */}
        {form.loanType && renderLoanSpecificSection()}

        {/* ── Common financial fields ── */}
        {form.loanType && (
          <div className="form-grid" style={{ marginTop: 20 }}>

            <div className="form-field">
              <label className="form-label">Loan Amount (₹) <span className="required">*</span></label>
              <input className="form-input" name="loanAmount" value={form.loanAmount} onChange={handleChange} placeholder="e.g. 500000" />
            </div>

            <div className="form-field">
              <label className="form-label">Monthly Income (₹) <span className="required">*</span></label>
              <input className="form-input" name="applicantIncome" value={form.applicantIncome} onChange={handleChange} placeholder="e.g. 50000" />
            </div>

            <div className="form-field">
              <label className="form-label">Co-applicant Income (₹)</label>
              <input className="form-input" name="coapplicantIncome" value={form.coapplicantIncome} onChange={handleChange} placeholder="0 if none" />
            </div>

            <div className="form-field">
              <label className="form-label">Loan Duration <span className="required">*</span></label>
              <select className="form-select" name="loanTerm" value={form.loanTerm} onChange={handleChange}>
                <option value="">Select</option>
                {(currentConfig?.terms || []).map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                Credit History <span className="required">*</span>
                <span className="info-icon" onClick={() => setShowCreditHelp(true)}>i</span>
              </label>
              <select className="form-select" name="creditHistory" value={form.creditHistory} onChange={handleChange}>
                <option value="">Select</option>
                <option value="1">Good (No missed payments)</option>
                <option value="0">Poor / Not sure</option>
              </select>
              <div className="credit-helper">
                <span>Don't know your score?</span>
                <button type="button" className="link-btn" onClick={() => setShowCreditHelp(true)}>Check here</button>
              </div>
              {appliedScoreBanner && (
                <div className="credit-helper" style={{ color: 'var(--teal-600)' }}>
                  ✓ Pre-filled from Credit Score Check (score: {appliedScoreBanner})
                </div>
              )}
            </div>

          </div>
        )}

        {apiError && <div className="api-error">{apiError}</div>}

        <div className="btn-row">
          <button className="btn-primary" onClick={handleSubmit} disabled={loading || !form.loanType}>
            {loading ? 'Analysing...' : 'Check Eligibility'}
          </button>
          <button className="btn-secondary" onClick={handleClear} title="Clears the form and removes saved data from this browser">
            🗑️ Clear Saved Data
          </button>
        </div>

        {/* ── Result Card ── */}
        {result && (
          <div className={`result-card ${result.approved ? 'result-approved' : 'result-rejected'}`}>

            <div className="result-decision-row">
              <div className={`result-decision-badge ${result.approved ? 'badge-approved-lg' : 'badge-rejected-lg'}`}>
                {result.approved ? '✓ Approved' : '✗ Rejected'}
              </div>
              <span className="result-ref">Ref: {result.refId}</span>
            </div>

            <div className="result-stats">
              <div className="result-stat">
                <div className="result-stat-value">{result.confidence}%</div>
                <div className="result-stat-label">Confidence</div>
              </div>
              <div className="result-stat">
                <div className="result-stat-value">{(result.probability * 100).toFixed(1)}%</div>
                <div className="result-stat-label">Approval probability</div>
              </div>
              <div className="result-stat">
                <div className="result-stat-value">{result.shapValues?.length || 0}</div>
                <div className="result-stat-label">Features analysed</div>
              </div>
              <div className="result-stat">
                <div className="result-stat-value" style={{ fontSize: 13 }}>{result.modelUsed}</div>
                <div className="result-stat-label">Model used</div>
              </div>
            </div>

            <button className="shap-cta-btn" onClick={onGoToDashboard}>
              📊 View Full SHAP Analysis on Dashboard →
            </button>

            {result.limeSummary && (
              <div className="lime-summary">
                <span style={{ fontWeight: 600 }}>LIME insight: </span>{result.limeSummary}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Missing fields popup ── */}
      {showPopup && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>⚠️ Missing Information</h3>
            <ul>{missingFields.map((f, i) => <li key={i}>{f.label}</li>)}</ul>
            <button className="btn-primary" onClick={() => setShowPopup(false)}>OK</button>
          </div>
        </div>
      )}

      {/* ── Credit history help popup ── */}
      {showCreditHelp && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>💡 How to estimate your credit score</h3>
            <ul>
              <li>✔ Pay EMIs on time</li>
              <li>✔ No loan defaults</li>
              <li>✔ Low credit card usage</li>
              <li>✔ Stable income</li>
            </ul>
            <p style={{ fontSize: 13, color: '#666', marginTop: 8 }}>
              Use the <b>"Credit Score"</b> tab in the sidebar to get a detailed score estimate
              (300–900) and auto-fill this field. If unsure, select <b>"Poor / Not sure"</b>.
            </p>
            <button className="btn-primary" onClick={() => setShowCreditHelp(false)}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
}
