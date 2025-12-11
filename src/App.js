import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import './App.css';

// ⚠️ PASTE YOUR FIREBASE CONFIG HERE ⚠️
const firebaseConfig = {
  apiKey: "AIzaSyD-ZPWteFTEMZlOZnlWJl4DW94DubSMPUU",
  authDomain: "my-auth-demo-af269.firebaseapp.com",
  projectId: "my-auth-demo-af269",
  storageBucket: "my-auth-demo-af269.firebasestorage.app",
  messagingSenderId: "988093433408",
  appId: "1:988093433408:web:6e531072a9714a6fd581a5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [user, setUser] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' }); // success/error messages

  // Check authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return unsubscribe;
  }, []);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ text: '', type: '' });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password) => {
    // At least 6 characters, one uppercase, one lowercase, one number
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
    return passwordRegex.test(password);
  };

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (!validateEmail(email)) {
      showMessage('Please enter a valid email address', 'error');
      setLoading(false);
      return;
    }

    if (!validatePassword(password)) {
      showMessage('Password must be at least 6 characters with uppercase, lowercase, and number', 'error');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      showMessage('Passwords do not match', 'error');
      setLoading(false);
      return;
    }

    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update profile with name
      if (name.trim()) {
        await updateProfile(userCredential.user, {
          displayName: name.trim()
        });
      }

      // Send email verification
      await sendEmailVerification(userCredential.user);
      
      showMessage('Account created! Please check your email to verify your account.', 'success');
      
      // Clear form
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setName('');
      
      // Show verification reminder
      setTimeout(() => {
        showMessage('Remember to verify your email before logging in!', 'info');
      }, 2000);

    } catch (error) {
      let errorMessage = error.message;
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please login instead.';
      }
      showMessage(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!validateEmail(email)) {
      showMessage('Please enter a valid email address', 'error');
      setLoading(false);
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Check if email is verified
      if (!userCredential.user.emailVerified) {
        showMessage('Please verify your email before logging in. Check your inbox!', 'warning');
        await sendEmailVerification(userCredential.user);
        await signOut(auth);
      } else {
        showMessage('Login successful!', 'success');
        setEmail('');
        setPassword('');
      }
    } catch (error) {
      let errorMessage = error.message;
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email. Please sign up first.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      }
      showMessage(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      showMessage('Please enter a valid email address', 'error');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      showMessage('Password reset email sent! Check your inbox.', 'success');
      setShowForgotPassword(false);
      setEmail('');
    } catch (error) {
      showMessage('Failed to send reset email. Please check the email address.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      showMessage('Logged out successfully!', 'success');
    } catch (error) {
      showMessage('Logout failed: ' + error.message, 'error');
    }
  };

  const resendVerification = async () => {
    if (!user) return;
    
    try {
      await sendEmailVerification(user);
      showMessage('Verification email sent! Check your inbox.', 'success');
    } catch (error) {
      showMessage('Failed to send verification email: ' + error.message, 'error');
    }
  };

  return (
    <div className="App">
      <div className="auth-container">
        <h1>🔐 Secure Auth System</h1>
        
        {/* Message Display */}
        {message.text && (
          <div className={`message ${message.type}`}>
            {message.text}
            {message.type === 'warning' && user && !user.emailVerified && (
              <button onClick={resendVerification} className="resend-btn">
                Resend Verification
              </button>
            )}
          </div>
        )}

        {/* User is Logged In */}
        {user ? (
          <div className="profile">
            <h2>Welcome{user.displayName ? `, ${user.displayName}` : ''}!</h2>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Status:</strong> 
              <span className={user.emailVerified ? 'verified' : 'unverified'}>
                {user.emailVerified ? ' ✅ Verified' : ' ⚠️ Not Verified'}
              </span>
            </p>
            
            {!user.emailVerified && (
              <div className="verification-warning">
                <p>Please verify your email to access all features.</p>
                <button onClick={resendVerification} className="verify-btn">
                  Resend Verification Email
                </button>
              </div>
            )}
            
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        ) : (
          /* User is NOT Logged In */
          <>
            {showForgotPassword ? (
              /* Forgot Password Form */
              <form onSubmit={handleForgotPassword} className="auth-form">
                <h2>Reset Password</h2>
                <div className="form-group">
                  <label>Enter your email</label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
                <button 
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="back-btn"
                >
                  Back to Login
                </button>
              </form>
            ) : (
              /* Login / Sign Up Form */
              <form onSubmit={isLogin ? handleLogin : handleSignUp} className="auth-form">
                <h2>{isLogin ? 'Login' : 'Create Account'}</h2>
                
                {!isLogin && (
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder={isLogin ? "Enter password" : "Min 6 chars, uppercase, lowercase, number"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  {!isLogin && (
                    <small className="password-hint">
                      Must contain uppercase, lowercase, and number
                    </small>
                  )}
                </div>

                {!isLogin && (
                  <div className="form-group">
                    <label>Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                <button type="submit" disabled={loading} className="submit-btn">
                  {loading ? 'Processing...' : (isLogin ? 'Login' : 'Sign Up')}
                </button>

                <div className="form-links">
                  {isLogin ? (
                    <>
                      <p>
                        Don't have an account?{' '}
                        <span onClick={() => setIsLogin(false)} className="link">
                          Sign Up
                        </span>
                      </p>
                      <p>
                        <span 
                          onClick={() => setShowForgotPassword(true)} 
                          className="link forgot-link"
                        >
                          Forgot Password?
                        </span>
                      </p>
                    </>
                  ) : (
                    <p>
                      Already have an account?{' '}
                      <span onClick={() => setIsLogin(true)} className="link">
                        Login
                      </span>
                    </p>
                  )}
                </div>
              </form>
            )}
          </>
        )}

        {/* Security Info Box */}
        <div className="security-info">
          <h3>🔒 Security Features Enabled</h3>
          <ul>
            <li>✓ Email verification required</li>
            <li>✓ Password confirmation</li>
            <li>✓ Password strength validation</li>
            <li>✓ Forgot password recovery</li>
            <li>✓ Secure Firebase backend</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;