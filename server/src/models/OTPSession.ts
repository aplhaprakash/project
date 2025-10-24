import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../database/connection';
import User from './User';

interface OTPSessionAttributes {
  id: string;
  user_id: string;
  otp_code: string;
  otp_type: 'login' | 'attendance' | 'password_reset';
  expires_at: Date;
  is_used: boolean;
  attempts: number;
  max_attempts: number;
  created_at: Date;
  updated_at: Date;
}

interface OTPSessionCreationAttributes extends Optional<OTPSessionAttributes, 'id' | 'created_at' | 'updated_at' | 'is_used' | 'attempts' | 'max_attempts'> {}

class OTPSession extends Model<OTPSessionAttributes, OTPSessionCreationAttributes> implements OTPSessionAttributes {
  public id!: string;
  public user_id!: string;
  public otp_code!: string;
  public otp_type!: 'login' | 'attendance' | 'password_reset';
  public expires_at!: Date;
  public is_used!: boolean;
  public attempts!: number;
  public max_attempts!: number;
  public created_at!: Date;
  public updated_at!: Date;

  // Associations
  public User?: User;

  // Instance methods
  public isExpired(): boolean {
    return new Date() > this.expires_at;
  }

  public canAttempt(): boolean {
    return this.attempts < this.max_attempts && !this.is_used && !this.isExpired();
  }

  public async incrementAttempts(): Promise<void> {
    this.attempts += 1;
    await this.save();
  }

  public async markAsUsed(): Promise<void> {
    this.is_used = true;
    await this.save();
  }
}

OTPSession.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
    },
    otp_code: {
      type: DataTypes.STRING(6),
      allowNull: false,
      validate: {
        len: [6, 6],
        isNumeric: true,
      },
    },
    otp_type: {
      type: DataTypes.ENUM('login', 'attendance', 'password_reset'),
      allowNull: false,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    is_used: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    max_attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 3,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'OTPSession',
    tableName: 'otp_sessions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['otp_code', 'otp_type'],
      },
      {
        fields: ['expires_at'],
      },
    ],
  }
);

// Associations
OTPSession.belongsTo(User, { foreignKey: 'user_id', as: 'User' });
User.hasMany(OTPSession, { foreignKey: 'user_id', as: 'OTPSessions' });

export default OTPSession;