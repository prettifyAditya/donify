'use client'
import React, { useState } from 'react'
import Image from 'next/image'
import Select from '../../atoms/Select'
import { useDispatch } from "react-redux";
import { setCustomerDonate } from "@/store/frontendSlice/donateNowReducer";
import { useRouter } from "next/navigation";

const Hero = ({ donations = [] }) => {
  const dispatch = useDispatch();
  const router = useRouter();

  const DDDonation = donations.map((item) => item.MonthlyDonorName);
  const [formData, setFormData] = useState({
    category: "",
  });

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [amount, setAmount] = useState(3000);
  const [customAmount, setCustomAmount] = useState('₹3,000');
  const [errors, setErrors] = useState({});

  const presetAmounts = [
    { label: '₹1,000/M', value: 1000 },
    { label: '₹3,000/M', value: 3000, popular: true },
    { label: '₹5,000/M', value: 5000 },
  ];

  const handlePreset = (value) => {
    setAmount(value);
    setCustomAmount(`₹${value.toLocaleString('en-IN')}`);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: '' }));
    }
  };

  const handleCustomInput = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    setAmount(Number(raw));
    setCustomAmount(raw ? `₹${Number(raw).toLocaleString('en-IN')}` : '');
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: '' }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (name === "category") {
      const match = donations.find((item) => item.MonthlyDonorName === value);
      setSelectedDonation(match || null);
      if (match) {
        setAmount(match.MonthlyDonorStartingPrice);
        setCustomAmount(`₹${Number(match.MonthlyDonorStartingPrice).toLocaleString('en-IN')}`);
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.category || !formData.category.trim()) {
      newErrors.category = 'Please select a monthly donor category';
    }

    if (!amount || Number(amount) <= 0) {
      newErrors.amount = 'Please enter a valid donation amount';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleDonateNow = () => {
    if (!validateForm()) return;
    if (!selectedDonation) return;

    const payload = {
      NGOFundID: selectedDonation.MonthlyDonorID,
      CustomerDonateType: "Monthly",
      CustomerDonateFor: selectedDonation.MonthlyDonorName,
      CustomerDonateImage: `/onlineImages/MonthlyDonorImages/${selectedDonation.MonthlyDonorImage}`,
      CustomerDonateAmount: amount,
      Url: selectedDonation.MonthlyDonorNameURL || selectedDonation.MonthlyDonorName,
      type: "Monthly",
    };
    dispatch(setCustomerDonate(payload));
    router.push("/pay-now");
  };

  return (
    <>
      <div className="monthly-donar-listing-banner">
        <div className="banner">
          <Image src="/assets/images/banner/monthly-donor-listing-banner.jpg" width={1394} height={414} alt='banner img'></Image>
          <div className="banner-wrapper">
            <div className="container">
              <div className="box-wrapper">
                <h1>Start a Ripple of Hope Today</h1>

                <div className="select-wrapper">
                  <Select
                    variant="quinary"
                    label="Select a Monthly Donor"
                    name="category"
                    className="select-dropdown"
                    id="category"
                    value={formData.category}
                    onChange={handleChange}
                    options={DDDonation}
                  />
                  {errors.category && (
                    <p className="verify" style={{ color: '#e53935', fontSize: '12px', marginTop: '4px' }}>{errors.category}</p>
                  )}
                </div>

                <div className="donation-box__input-wrapper">
                  <input
                    type="text"
                    className="donation-box__input"
                    value={customAmount}
                    onChange={handleCustomInput}
                    placeholder="₹0"
                  />
                  {errors.amount && (
                    <p className="verify" style={{ color: '#e53935', fontSize: '12px', marginTop: '4px' }}>{errors.amount}</p>
                  )}
                </div>
                <div className="donation-box__presets">
                  <span className="most-popular">
                    MOST POPULAR
                  </span>
                  {presetAmounts.map((preset) => (
                    <button
                      key={preset.value}
                      className={`donation-box__preset-btn ${amount === preset.value ? 'active' : ''}`}
                      onClick={() => handlePreset(preset.value)}
                    >
                      {preset.popular}
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  className="donation-box__submit btn gradient-btn"
                  onClick={handleDonateNow}
                >
                  Donate Monthly
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}



export default Hero