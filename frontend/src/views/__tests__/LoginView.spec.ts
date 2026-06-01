import { mount } from '@vue/test-utils';
import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import LoginView from '../LoginView.vue';
import api from '../../services/api';

//we mock the entire API service layer to isolate the UI component
vi.mock('../../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}));

//we also mock vue-router since router.push() is triggered inside the component
const mockPush = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe('LoginView.vue Component Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should trigger API post call with correct credentials on form submit', async () => {
    // Arrange: mount the component in isolation using happy-dom
    const wrapper = mount(LoginView);
    
    // simulate API returning a successful JWT token response
    // Using Mock type from vitest fixes the 'Cannot find namespace vi' error
    const mockPost = api.post as Mock;
    mockPost.mockResolvedValueOnce({
      data: { access_token: 'fake-jwt-token' },
    });

    // Act: select the email and password input fields and inject data
    const emailInput = wrapper.find('input[type="email"]');
    const passwordInput = wrapper.find('input[type="password"]');
    
    await emailInput.setValue('maia@test.com');
    await passwordInput.setValue('password123');

    // trigger form submission
    await wrapper.find('form').trigger('submit.prevent');

    // Assert: check if Axios was called with exact JSON format parameters
    expect(mockPost).toHaveBeenCalledWith('/auth/login', {
      email: 'maia@test.com',
      password: 'password123',
    });
    
    // check if user was redirected to the gallery
    expect(mockPush).toHaveBeenCalledWith('/gallery');
  });

  it('should dynamically display error message when API authentication fails', async () => {
    // Arrange
    const wrapper = mount(LoginView);
    
    // simulate API returning a 401 UnauthorizedException
    const mockPost = api.post as Mock;
    mockPost.mockRejectedValueOnce({
      response: {
        data: { message: 'Invalid credentials' },
      },
    });

    // Act
    await wrapper.find('input[type="email"]').setValue('wrong@test.com');
    await wrapper.find('input[type="password"]').setValue('wrongpassword');
    await wrapper.find('form').trigger('submit.prevent');

    // Assert: Verify that Vue reacted functional-wise to state mutation (O5)
    const errorParagraph = wrapper.find('.error');
    expect(errorParagraph.exists()).toBe(true);
    expect(errorParagraph.text()).toBe('Invalid credentials');
  });
});