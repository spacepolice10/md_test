class AddNameToTimeSlots < ActiveRecord::Migration[8.1]
  def change
    add_column :time_slots, :name, :string
  end
end
