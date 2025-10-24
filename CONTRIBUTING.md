# Contributing to OTP-Based College Attendance System

Thank you for your interest in contributing to the OTP-Based College Attendance System! This document provides guidelines and information for contributors.

## 🤝 How to Contribute

### Reporting Issues
1. **Search existing issues** first to avoid duplicates
2. **Use issue templates** when available
3. **Provide detailed information** including:
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment details (OS, browser, Node.js version)
   - Screenshots or error logs if applicable

### Suggesting Features
1. **Check existing feature requests** to avoid duplicates
2. **Describe the problem** your feature would solve
3. **Explain your proposed solution** in detail
4. **Consider the impact** on existing functionality

### Code Contributions

#### Getting Started
1. **Fork the repository**
2. **Clone your fork**
   ```bash
   git clone https://github.com/your-username/otp-attendance-system.git
   cd otp-attendance-system
   ```
3. **Install dependencies**
   ```bash
   npm install
   cd server && npm install && cd ..
   ```
4. **Set up development environment** (see README.md)

#### Development Workflow
1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
2. **Make your changes**
3. **Test your changes**
   ```bash
   npm test
   npm run test:integration
   ```
4. **Commit your changes**
   ```bash
   git commit -m "feat: add new feature description"
   ```
5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```
6. **Create a Pull Request**

## 📝 Coding Standards

### General Guidelines
- **Follow existing code style** and patterns
- **Write clear, self-documenting code**
- **Add comments for complex logic**
- **Keep functions small and focused**
- **Use meaningful variable and function names**

### TypeScript Guidelines
- **Use strict TypeScript** configuration
- **Define proper interfaces** for all data structures
- **Avoid `any` type** unless absolutely necessary
- **Use proper type annotations** for function parameters and return types

### React Guidelines
- **Use functional components** with hooks
- **Follow React best practices**
- **Use proper prop types** with TypeScript interfaces
- **Implement proper error boundaries**
- **Use meaningful component names**

### Backend Guidelines
- **Follow RESTful API conventions**
- **Implement proper error handling**
- **Use middleware for common functionality**
- **Validate all inputs**
- **Follow security best practices**

### Database Guidelines
- **Use proper migrations** for schema changes
- **Add appropriate indexes** for performance
- **Follow naming conventions** for tables and columns
- **Implement proper relationships** between entities

## 🧪 Testing Guidelines

### Frontend Testing
- **Write unit tests** for components using Jest and React Testing Library
- **Test user interactions** and component behavior
- **Mock external dependencies** appropriately
- **Aim for good test coverage** (>80%)

### Backend Testing
- **Write unit tests** for individual functions
- **Write integration tests** for API endpoints
- **Test error scenarios** and edge cases
- **Mock external services** (SMS, email, file storage)

### Test Structure
```javascript
describe('Component/Function Name', () => {
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  it('should do something specific', () => {
    // Test implementation
  });

  it('should handle error cases', () => {
    // Error testing
  });
});
```

## 📋 Pull Request Guidelines

### Before Submitting
- [ ] **Code follows project standards**
- [ ] **All tests pass**
- [ ] **No linting errors**
- [ ] **Documentation updated** if needed
- [ ] **Commit messages follow convention**

### PR Description Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Tests pass
- [ ] Documentation updated
```

### Commit Message Convention
We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(auth): add face recognition login
fix(api): resolve OTP expiration issue
docs(readme): update installation instructions
```

## 🏗️ Project Structure

### Frontend Structure
```
src/
├── components/          # Reusable UI components
├── pages/              # Page components
├── hooks/              # Custom React hooks
├── services/           # API and external services
├── utils/              # Utility functions
├── types/              # TypeScript type definitions
├── styles/             # Global styles
└── tests/              # Test files
```

### Backend Structure
```
server/src/
├── controllers/        # Request handlers
├── models/            # Database models
├── routes/            # API routes
├── middleware/        # Express middleware
├── services/          # Business logic
├── utils/             # Utility functions
├── types/             # TypeScript types
├── database/          # Database configuration
└── tests/             # Test files
```

## 🔧 Development Tools

### Required Tools
- **Node.js** (v16+)
- **npm** or **yarn**
- **PostgreSQL** (v12+)
- **Redis** (v6+)
- **Git**

### Recommended Tools
- **VS Code** with extensions:
  - TypeScript and JavaScript Language Features
  - ESLint
  - Prettier
  - GitLens
  - Thunder Client (for API testing)

### Code Quality Tools
- **ESLint** for code linting
- **Prettier** for code formatting
- **Husky** for git hooks
- **lint-staged** for pre-commit checks

## 🐛 Debugging Guidelines

### Frontend Debugging
- Use **React Developer Tools**
- Use **browser console** for logging
- Implement **error boundaries** for error handling
- Use **network tab** to debug API calls

### Backend Debugging
- Use **console.log** or **debug** package for logging
- Use **Postman** or **Thunder Client** for API testing
- Check **database logs** for query issues
- Monitor **Redis** for caching issues

## 📚 Resources

### Documentation
- [React Documentation](https://reactjs.org/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)
- [Express.js Documentation](https://expressjs.com)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)
- [Redis Documentation](https://redis.io/documentation)

### Learning Resources
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Sequelize Documentation](https://sequelize.org/docs/v6)
- [Socket.IO Documentation](https://socket.io/docs/v4)

## 🎯 Areas for Contribution

### High Priority
- [ ] **Performance optimization**
- [ ] **Security enhancements**
- [ ] **Test coverage improvement**
- [ ] **Documentation updates**
- [ ] **Bug fixes**

### Medium Priority
- [ ] **UI/UX improvements**
- [ ] **New features**
- [ ] **Code refactoring**
- [ ] **Accessibility improvements**

### Low Priority
- [ ] **Code cleanup**
- [ ] **Developer experience improvements**
- [ ] **Build process optimization**

## 🏆 Recognition

Contributors will be recognized in:
- **README.md** contributors section
- **CHANGELOG.md** for significant contributions
- **GitHub releases** for major features

## 📞 Getting Help

If you need help:
1. **Check existing documentation**
2. **Search closed issues** for similar problems
3. **Ask in discussions** for general questions
4. **Create an issue** for bugs or feature requests
5. **Contact maintainers** for urgent matters

## 📄 License

By contributing to this project, you agree that your contributions will be licensed under the same license as the project (MIT License).

---

**Thank you for contributing to the OTP-Based College Attendance System! 🎉**