class CreateTimeSlots < ActiveRecord::Migration[8.1]
  def change
    create_table :time_slots do |t|
      t.date :date, null: false
      t.time :starts, null: false
      t.time :ends, null: false

      t.timestamps
    end
    add_index :time_slots, [ :date, :starts, :ends ]
  end
end
