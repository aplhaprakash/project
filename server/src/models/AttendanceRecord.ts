import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../database/connection';
import User from './User';

interface AttendanceRecordAttributes {
  id: string;
  user_id: string;
  date: Date;
  time: string;
  verification_method: 'otp' | 'face' | 'both';
  location?: string;
  ip_address?: string;
  device_info?: string;
  created_at: Date;
  updated_at: Date;
}

interface AttendanceRecordCreationAttributes extends Optional<AttendanceRecordAttributes, 'id' | 'created_at' | 'updated_at' | 'location' | 'ip_address' | 'device_info'> {}

class AttendanceRecord extends Model<AttendanceRecordAttributes, AttendanceRecordCreationAttributes> implements AttendanceRecordAttributes {
  public id!: string;
  public user_id!: string;
  public date!: Date;
  public time!: string;
  public verification_method!: 'otp' | 'face' | 'both';
  public location?: string;
  public ip_address?: string;
  public device_info?: string;
  public created_at!: Date;
  public updated_at!: Date;

  // Associations
  public User?: User;
}

AttendanceRecord.init(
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
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    time: {
      type: DataTypes.TIME,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    verification_method: {
      type: DataTypes.ENUM('otp', 'face', 'both'),
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ip_address: {
      type: DataTypes.INET,
      allowNull: true,
    },
    device_info: {
      type: DataTypes.TEXT,
      allowNull: true,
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
    modelName: 'AttendanceRecord',
    tableName: 'attendance_records',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['user_id', 'date'],
        unique: true,
      },
      {
        fields: ['date'],
      },
    ],
  }
);

// Associations
AttendanceRecord.belongsTo(User, { foreignKey: 'user_id', as: 'User' });
User.hasMany(AttendanceRecord, { foreignKey: 'user_id', as: 'AttendanceRecords' });

export default AttendanceRecord;