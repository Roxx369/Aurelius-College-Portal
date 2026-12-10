(() => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const connectValidation = (form, validate) => {
    if (!form) return;
    form.querySelectorAll('input, select').forEach(field => {
      field.addEventListener('input', () => field.setCustomValidity(''));
      field.addEventListener('change', () => field.setCustomValidity(''));
    });
    form.addEventListener('submit', event => {
      const invalidMessage = validate(form);
      if (invalidMessage) {
        event.preventDefault();
        invalidMessage.field.setCustomValidity(invalidMessage.message);
        invalidMessage.field.reportValidity();
      }
    });
  };

  connectValidation(document.querySelector('#servlet-login-form'), form => {
    const email = form.elements.email;
    if (!emailPattern.test(email.value.trim())) {
      return { field: email, message: 'Enter a valid email address.' };
    }
    const password = form.elements.password;
    if (password.value.length < 8 || password.value.length > 128) {
      return { field: password, message: 'Password must be between 8 and 128 characters.' };
    }
    return null;
  });

  connectValidation(document.querySelector('#servlet-account-form, #servlet-register-form'), form => {
    const name = form.elements.name;
    if (name.value.trim().length < 2 || name.value.trim().length > 80) {
      return { field: name, message: 'Name must be between 2 and 80 characters.' };
    }
    const email = form.elements.email;
    if (!emailPattern.test(email.value.trim())) {
      return { field: email, message: 'Enter a valid email address.' };
    }
    const password = form.elements.password;
    if (password.value.length < 8 || password.value.length > 128) {
      return { field: password, message: 'Password must be between 8 and 128 characters.' };
    }
    const confirmation = form.elements.confirmPassword;
    if (password.value !== confirmation.value) {
      return { field: confirmation, message: 'Passwords do not match.' };
    }
    return null;
  });
})();
